package io.github.mehad605.twenty9

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.PrintWriter
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/**
 * Native Android LAN plugin for zero-internet Wi-Fi / Hotspot play.
 * Uses Android NsdManager (mDNS/DNS-SD) for automatic room discovery and
 * newline-delimited UTF-8 JSON over local TCP sockets.
 */
@CapacitorPlugin(name = "LanTable")
class LanTablePlugin : Plugin() {
    companion object {
        private const val SERVICE_TYPE = "_twenty9._tcp."
    }

    private val executor = Executors.newCachedThreadPool()
    private var nsdManager: NsdManager? = null
    private var registrationListener: NsdManager.RegistrationListener? = null
    private var discoveryListener: NsdManager.DiscoveryListener? = null

    private var serverSocket: ServerSocket? = null
    private val hostClients = ConcurrentHashMap<String, ClientConn>()
    private var guestSocket: Socket? = null
    private var guestWriter: PrintWriter? = null

    private data class ClientConn(val socket: Socket, val writer: PrintWriter)

    @PluginMethod
    fun startHost(call: PluginCall) {
        val roomCode = call.getString("roomCode") ?: "LAN"
        val hostName = call.getString("hostName") ?: "Host"

        stopHostInternal()
        try {
            val srv = ServerSocket(0)
            serverSocket = srv
            val port = srv.localPort
            val localIp = findLocalIpv4() ?: "127.0.0.1"

            // Accept incoming LAN guests
            executor.execute {
                var seq = 1
                while (!srv.isClosed) {
                    try {
                        val sock = srv.accept()
                        val peerId = "lan_peer_${seq++}"
                        val writer = PrintWriter(sock.getOutputStream(), true)
                        hostClients[peerId] = ClientConn(sock, writer)
                        notifyListeners("peerJoined", JSObject().put("peerId", peerId))

                        executor.execute {
                            try {
                                val reader = BufferedReader(InputStreamReader(sock.getInputStream()))
                                var line = reader.readLine()
                                while (line != null) {
                                    notifyListeners(
                                        "peerMessage",
                                        JSObject().put("peerId", peerId).put("payload", line)
                                    )
                                    line = reader.readLine()
                                }
                            } catch (_: Exception) {
                            } finally {
                                hostClients.remove(peerId)
                                try { sock.close() } catch (_: Exception) {}
                                notifyListeners("peerLeft", JSObject().put("peerId", peerId))
                            }
                        }
                    } catch (_: Exception) {
                        break
                    }
                }
            }

            // Advertise via Android NsdManager
            val nsd = context.getSystemService(Context.NSD_SERVICE) as NsdManager
            nsdManager = nsd
            val info = NsdServiceInfo().apply {
                serviceName = "T29-$roomCode-$hostName"
                serviceType = SERVICE_TYPE
                this.port = port
            }
            val reg = object : NsdManager.RegistrationListener {
                override fun onServiceRegistered(serviceInfo: NsdServiceInfo) {}
                override fun onRegistrationFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {}
                override fun onServiceUnregistered(serviceInfo: NsdServiceInfo) {}
                override fun onUnregistrationFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {}
            }
            registrationListener = reg
            nsd.registerService(info, NsdManager.PROTOCOL_DNS_SD, reg)

            call.resolve(JSObject().put("port", port).put("hostIp", localIp))
        } catch (e: Exception) {
            call.reject("Failed to start LAN host: ${e.message}")
        }
    }

    @PluginMethod
    fun stopHost(call: PluginCall) {
        stopHostInternal()
        call.resolve()
    }

    @PluginMethod
    fun startDiscovery(call: PluginCall) {
        stopDiscoveryInternal()
        try {
            val nsd = context.getSystemService(Context.NSD_SERVICE) as NsdManager
            nsdManager = nsd
            val listener = object : NsdManager.DiscoveryListener {
                override fun onDiscoveryStarted(regType: String) {}
                override fun onServiceFound(service: NsdServiceInfo) {
                    if (!service.serviceName.startsWith("T29-")) return
                    @Suppress("DEPRECATION")
                    nsd.resolveService(service, object : NsdManager.ResolveListener {
                        override fun onResolveFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {}
                        override fun onServiceResolved(resolved: NsdServiceInfo) {
                            val parts = resolved.serviceName.split("-", limit = 3)
                            val roomCode = parts.getOrNull(1) ?: "LAN"
                            val hostName = parts.getOrNull(2) ?: "Host"
                            val ip = resolved.host?.hostAddress ?: return
                            notifyListeners(
                                "roomDiscovered",
                                JSObject()
                                    .put("serviceName", resolved.serviceName)
                                    .put("roomCode", roomCode)
                                    .put("hostName", hostName)
                                    .put("hostIp", ip)
                                    .put("port", resolved.port)
                            )
                        }
                    })
                }
                override fun onServiceLost(service: NsdServiceInfo) {}
                override fun onDiscoveryStopped(serviceType: String) {}
                override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) {}
                override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) {}
            }
            discoveryListener = listener
            nsd.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, listener)
            call.resolve()
        } catch (e: Exception) {
            call.reject("Failed to start LAN discovery: ${e.message}")
        }
    }

    @PluginMethod
    fun stopDiscovery(call: PluginCall) {
        stopDiscoveryInternal()
        call.resolve()
    }

    @PluginMethod
    fun connectToHost(call: PluginCall) {
        val hostIp = call.getString("hostIp") ?: return call.reject("Missing hostIp")
        val port = call.getInt("port") ?: return call.reject("Missing port")
        disconnectInternal()

        executor.execute {
            try {
                val sock = Socket(hostIp, port)
                val writer = PrintWriter(sock.getOutputStream(), true)
                guestSocket = sock
                guestWriter = writer
                notifyListeners("peerJoined", JSObject().put("peerId", "lan_host"))
                call.resolve()

                val reader = BufferedReader(InputStreamReader(sock.getInputStream()))
                var line = reader.readLine()
                while (line != null) {
                    notifyListeners(
                        "peerMessage",
                        JSObject().put("peerId", "lan_host").put("payload", line)
                    )
                    line = reader.readLine()
                }
            } catch (e: Exception) {
                call.reject("Could not connect to LAN host: ${e.message}")
            } finally {
                disconnectInternal()
                notifyListeners("peerLeft", JSObject().put("peerId", "lan_host"))
            }
        }
    }

    @PluginMethod
    fun disconnect(call: PluginCall) {
        disconnectInternal()
        call.resolve()
    }

    @PluginMethod
    fun sendToPeer(call: PluginCall) {
        val peerId = call.getString("peerId") ?: ""
        val payload = call.getString("payload") ?: ""
        executor.execute {
            if (guestWriter != null) {
                guestWriter?.println(payload)
            } else {
                hostClients[peerId]?.writer?.println(payload)
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun broadcast(call: PluginCall) {
        val payload = call.getString("payload") ?: ""
        executor.execute {
            if (guestWriter != null) {
                guestWriter?.println(payload)
            } else {
                for (c in hostClients.values()) {
                    c.writer.println(payload)
                }
            }
        }
        call.resolve()
    }

    private fun stopHostInternal() {
        try { registrationListener?.let { nsdManager?.unregisterService(it) } } catch (_: Exception) {}
        registrationListener = null
        try { serverSocket?.close() } catch (_: Exception) {}
        serverSocket = null
        for (c in hostClients.values()) {
            try { c.socket.close() } catch (_: Exception) {}
        }
        hostClients.clear()
    }

    private fun stopDiscoveryInternal() {
        try { discoveryListener?.let { nsdManager?.stopServiceDiscovery(it) } } catch (_: Exception) {}
        discoveryListener = null
    }

    private fun disconnectInternal() {
        try { guestSocket?.close() } catch (_: Exception) {}
        guestSocket = null
        guestWriter = null
    }

    private fun findLocalIpv4(): String? {
        val interfaces = NetworkInterface.getNetworkInterfaces() ?: return null
        for (intf in interfaces) {
            if (intf.isLoopback || !intf.isUp) continue
            for (addr in intf.inetAddresses) {
                if (addr is Inet4Address && !addr.isLoopbackAddress) {
                    return addr.hostAddress
                }
            }
        }
        return null
    }
}
