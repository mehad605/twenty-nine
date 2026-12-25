package io.github.mehad605.twenty9;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.Enumeration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "LanTable")
public class LanTablePlugin extends Plugin {
    private static final String SERVICE_TYPE = "_twenty9._tcp.";

    private final ExecutorService executor = Executors.newCachedThreadPool();
    private NsdManager nsdManager;
    private NsdManager.RegistrationListener registrationListener;
    private NsdManager.DiscoveryListener discoveryListener;

    private ServerSocket serverSocket;
    private final Map<String, ClientConn> hostClients = new ConcurrentHashMap<>();
    private Socket guestSocket;
    private PrintWriter guestWriter;

    private static class ClientConn {
        final Socket socket;
        final PrintWriter writer;
        ClientConn(Socket socket, PrintWriter writer) {
            this.socket = socket;
            this.writer = writer;
        }
    }

    @PluginMethod
    public void startHost(PluginCall call) {
        String roomCode = call.getString("roomCode", "LAN");
        String hostName = call.getString("hostName", "Host");

        stopHostInternal();
        try {
            ServerSocket srv = new ServerSocket(0);
            serverSocket = srv;
            int port = srv.getLocalPort();
            String localIp = findLocalIpv4();

            executor.execute(() -> {
                int seq = 1;
                while (!srv.isClosed()) {
                    try {
                        Socket sock = srv.accept();
                        sock.setTcpNoDelay(true);
                        String peerId = "lan_peer_" + (seq++);
                        PrintWriter writer = new PrintWriter(sock.getOutputStream(), true);
                        hostClients.put(peerId, new ClientConn(sock, writer));
                        notifyListeners("peerJoined", new JSObject().put("peerId", peerId));

                        executor.execute(() -> {
                            try (BufferedReader reader = new BufferedReader(new InputStreamReader(sock.getInputStream()))) {
                                String line;
                                while ((line = reader.readLine()) != null) {
                                    notifyListeners("peerMessage", new JSObject().put("peerId", peerId).put("payload", line));
                                }
                            } catch (Exception ignored) {
                            } finally {
                                hostClients.remove(peerId);
                                try { sock.close(); } catch (Exception ignored) {}
                                notifyListeners("peerLeft", new JSObject().put("peerId", peerId));
                            }
                        });
                    } catch (Exception e) {
                        break;
                    }
                }
            });

            nsdManager = (NsdManager) getContext().getSystemService(Context.NSD_SERVICE);
            NsdServiceInfo info = new NsdServiceInfo();
            String safeRoom = roomCode.replace("|", "");
            String safeHost = hostName.replace("|", "");
            info.setServiceName("T29|" + safeRoom + "|" + safeHost);
            info.setServiceType(SERVICE_TYPE);
            info.setPort(port);
            info.setAttribute("room", safeRoom);
            info.setAttribute("host", safeHost);

            registrationListener = new NsdManager.RegistrationListener() {
                @Override public void onServiceRegistered(NsdServiceInfo serviceInfo) {}
                @Override public void onRegistrationFailed(NsdServiceInfo serviceInfo, int errorCode) {}
                @Override public void onServiceUnregistered(NsdServiceInfo serviceInfo) {}
                @Override public void onUnregistrationFailed(NsdServiceInfo serviceInfo, int errorCode) {}
            };
            nsdManager.registerService(info, NsdManager.PROTOCOL_DNS_SD, registrationListener);

            call.resolve(new JSObject().put("port", port).put("hostIp", localIp));
        } catch (Exception e) {
            call.reject("Failed to start LAN host: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stopHost(PluginCall call) {
        stopHostInternal();
        call.resolve();
    }

    @PluginMethod
    public void startDiscovery(PluginCall call) {
        stopDiscoveryInternal();
        try {
            nsdManager = (NsdManager) getContext().getSystemService(Context.NSD_SERVICE);
            discoveryListener = new NsdManager.DiscoveryListener() {
                @Override public void onDiscoveryStarted(String regType) {}
                @Override public void onServiceFound(NsdServiceInfo service) {
                    String sName = service.getServiceName();
                    if (sName == null || (!sName.startsWith("T29|") && !sName.startsWith("T29-"))) return;
                    nsdManager.resolveService(service, new NsdManager.ResolveListener() {
                        @Override public void onResolveFailed(NsdServiceInfo serviceInfo, int errorCode) {}
                        @Override public void onServiceResolved(NsdServiceInfo resolved) {
                            if (resolved.getHost() == null) return;
                            String roomCode = "LAN";
                            String hostName = "Host";
                            Map<String, byte[]> attrs = resolved.getAttributes();
                            if (attrs != null && attrs.get("room") != null) {
                                roomCode = new String(attrs.get("room"), StandardCharsets.UTF_8);
                                if (attrs.get("host") != null) {
                                    hostName = new String(attrs.get("host"), StandardCharsets.UTF_8);
                                }
                            } else if (resolved.getServiceName().startsWith("T29|")) {
                                String[] parts = resolved.getServiceName().split("\\|", 3);
                                if (parts.length > 1) roomCode = parts[1];
                                if (parts.length > 2) hostName = parts[2];
                            } else {
                                String[] parts = resolved.getServiceName().split("-", 3);
                                if (parts.length > 1) roomCode = parts[1];
                                if (parts.length > 2) hostName = parts[2];
                            }
                            notifyListeners("roomDiscovered", new JSObject()
                                .put("serviceName", resolved.getServiceName())
                                .put("roomCode", roomCode)
                                .put("hostName", hostName)
                                .put("hostIp", resolved.getHost().getHostAddress())
                                .put("port", resolved.getPort()));
                        }
                    });
                }
                @Override public void onServiceLost(NsdServiceInfo service) {}
                @Override public void onDiscoveryStopped(String serviceType) {}
                @Override public void onStartDiscoveryFailed(String serviceType, int errorCode) {}
                @Override public void onStopDiscoveryFailed(String serviceType, int errorCode) {}
            };
            nsdManager.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, discoveryListener);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to start LAN discovery: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stopDiscovery(PluginCall call) {
        stopDiscoveryInternal();
        call.resolve();
    }

    @PluginMethod
    public void connectToHost(PluginCall call) {
        String hostIp = call.getString("hostIp");
        Integer port = call.getInt("port");
        if (hostIp == null || port == null) {
            call.reject("Missing hostIp or port");
            return;
        }
        disconnectInternal();

        executor.execute(() -> {
            boolean resolved = false;
            try {
                Socket sock = new Socket();
                sock.connect(new InetSocketAddress(hostIp, port), 5000);
                sock.setTcpNoDelay(true);
                PrintWriter writer = new PrintWriter(sock.getOutputStream(), true);
                guestSocket = sock;
                guestWriter = writer;
                notifyListeners("peerJoined", new JSObject().put("peerId", "lan_host"));
                resolved = true;
                call.resolve();

                try (BufferedReader reader = new BufferedReader(new InputStreamReader(sock.getInputStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        notifyListeners("peerMessage", new JSObject().put("peerId", "lan_host").put("payload", line));
                    }
                }
            } catch (Exception e) {
                if (!resolved) {
                    call.reject("Could not connect to LAN host: " + e.getMessage());
                }
            } finally {
                disconnectInternal();
                if (resolved) {
                    notifyListeners("peerLeft", new JSObject().put("peerId", "lan_host"));
                }
            }
        });
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        disconnectInternal();
        call.resolve();
    }

    @PluginMethod
    public void sendToPeer(PluginCall call) {
        String peerId = call.getString("peerId", "");
        String payload = call.getString("payload", "");
        executor.execute(() -> {
            if (guestWriter != null) {
                guestWriter.println(payload);
            } else {
                ClientConn c = hostClients.get(peerId);
                if (c != null) c.writer.println(payload);
            }
        });
        call.resolve();
    }

    @PluginMethod
    public void broadcast(PluginCall call) {
        String payload = call.getString("payload", "");
        executor.execute(() -> {
            if (guestWriter != null) {
                guestWriter.println(payload);
            } else {
                for (ClientConn c : hostClients.values()) {
                    c.writer.println(payload);
                }
            }
        });
        call.resolve();
    }

    private void stopHostInternal() {
        try { if (registrationListener != null && nsdManager != null) nsdManager.unregisterService(registrationListener); } catch (Exception ignored) {}
        registrationListener = null;
        try { if (serverSocket != null) serverSocket.close(); } catch (Exception ignored) {}
        serverSocket = null;
        for (ClientConn c : hostClients.values()) {
            try { c.socket.close(); } catch (Exception ignored) {}
        }
        hostClients.clear();
    }

    private void stopDiscoveryInternal() {
        try { if (discoveryListener != null && nsdManager != null) nsdManager.stopServiceDiscovery(discoveryListener); } catch (Exception ignored) {}
        discoveryListener = null;
    }

    private void disconnectInternal() {
        try { if (guestSocket != null) guestSocket.close(); } catch (Exception ignored) {}
        guestSocket = null;
        guestWriter = null;
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://")) {
            call.reject("Only https:// URLs are allowed");
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to open browser: " + e.getMessage());
        }
    }

    private String findLocalIpv4() {
        try {
            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            while (interfaces != null && interfaces.hasMoreElements()) {
                NetworkInterface intf = interfaces.nextElement();
                if (intf.isLoopback() || !intf.isUp()) continue;
                Enumeration<InetAddress> addrs = intf.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (addr instanceof Inet4Address && !addr.isLoopbackAddress()) {
                        return addr.getHostAddress();
                    }
                }
            }
        } catch (Exception ignored) {}
        return "127.0.0.1";
    }
}
