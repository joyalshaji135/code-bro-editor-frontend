import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { SocketEvent } from "@/types/socket"
import { USER_STATUS } from "@/types/user"
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react"
import { toast } from "react-hot-toast"
import { useLocation, useNavigate } from "react-router-dom"
import { v4 as uuidv4 } from "uuid"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Users, 
  Key, 
  User, 
  Rocket, 
  Sparkles,
  Copy,
  CheckCircle
} from "lucide-react"

const FormComponent = () => {
    const location = useLocation()
    const { currentUser, setCurrentUser, status, setStatus } = useAppContext()
    const { socket } = useSocket()
    const [isCopied, setIsCopied] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)

    const usernameRef = useRef<HTMLInputElement | null>(null)
    const navigate = useNavigate()

    const createNewRoomId = async () => {
        setIsGenerating(true)
        // Add a small delay for better UX
        await new Promise(resolve => setTimeout(resolve, 500))
        const newRoomId = uuidv4()
        setCurrentUser({ ...currentUser, roomId: newRoomId })
        setIsGenerating(false)
        setIsCopied(false)
        toast.success("✨ Created a new Room ID!")
        usernameRef.current?.focus()
    }

    const copyRoomId = async () => {
        if (!currentUser.roomId) return
        try {
            await navigator.clipboard.writeText(currentUser.roomId)
            setIsCopied(true)
            toast.success("Room ID copied to clipboard!")
            setTimeout(() => setIsCopied(false), 2000)
        } catch (err) {
            toast.error("Failed to copy Room ID")
        }
    }

    const handleInputChanges = (e: ChangeEvent<HTMLInputElement>) => {
        const name = e.target.name
        const value = e.target.value
        setCurrentUser({ ...currentUser, [name]: value })
    }

    const validateForm = () => {
        if (currentUser.username.trim().length === 0) {
            toast.error("Please enter your username")
            return false
        } else if (currentUser.roomId.trim().length === 0) {
            toast.error("Please enter a room ID")
            return false
        } else if (currentUser.roomId.trim().length < 5) {
            toast.error("Room ID must be at least 5 characters long")
            return false
        } else if (currentUser.username.trim().length < 3) {
            toast.error("Username must be at least 3 characters long")
            return false
        }
        return true
    }

    const joinRoom = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (status === USER_STATUS.ATTEMPTING_JOIN) return
        if (!validateForm()) return
        toast.loading("Joining room...")
        setStatus(USER_STATUS.ATTEMPTING_JOIN)
        socket.emit(SocketEvent.JOIN_REQUEST, currentUser)
    }

    useEffect(() => {
        if (currentUser.roomId.length > 0) return
        if (location.state?.roomId) {
            setCurrentUser({ ...currentUser, roomId: location.state.roomId })
            if (currentUser.username.length === 0) {
                toast.success("Enter your username to join the room")
            }
        }
    }, [currentUser, location.state?.roomId, setCurrentUser])

    useEffect(() => {
        if (status === USER_STATUS.DISCONNECTED && !socket.connected) {
            socket.connect()
            return
        }

        const isRedirect = sessionStorage.getItem("redirect") || false

        if (status === USER_STATUS.JOINED && !isRedirect) {
            const username = currentUser.username
            sessionStorage.setItem("redirect", "true")
            navigate(`/editor/${currentUser.roomId}`, {
                state: {
                    username,
                },
            })
        } else if (status === USER_STATUS.JOINED && isRedirect) {
            sessionStorage.removeItem("redirect")
            setStatus(USER_STATUS.DISCONNECTED)
            socket.disconnect()
            socket.connect()
        }
    }, [currentUser, location.state?.redirect, navigate, setStatus, socket, status])

    return (
        <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex w-full max-w-md flex-col items-center justify-center gap-6 p-8"
        >
            {/* Header */}
            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-center mb-4"
            >
                <motion.div
                    className="flex items-center justify-center gap-3 mb-4"
                    whileHover={{ scale: 1.05 }}
                >
                    <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg">
                        <Users className="w-8 h-8 text-white" />
                    </div>
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                        Join Room
                    </h2>
                </motion.div>
                <p className="text-gray-400">
                    Enter your details to start collaborating
                </p>
            </motion.div>

            <form onSubmit={joinRoom} className="flex w-full flex-col gap-5">
                {/* Room ID Field */}
                <motion.div
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="relative"
                >
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Key className="h-5 w-5 text-purple-400" />
                    </div>
                    <input
                        type="text"
                        name="roomId"
                        placeholder="Room ID"
                        className="w-full pl-10 pr-12 py-4 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white placeholder-gray-400 backdrop-blur-sm transition-all duration-300"
                        onChange={handleInputChanges}
                        value={currentUser.roomId}
                    />
                    {currentUser.roomId && (
                        <motion.button
                            type="button"
                            onClick={copyRoomId}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center"
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                        >
                            <AnimatePresence mode="wait">
                                {isCopied ? (
                                    <motion.div
                                        key="check"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        exit={{ scale: 0 }}
                                    >
                                        <CheckCircle className="h-5 w-5 text-green-400" />
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="copy"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        exit={{ scale: 0 }}
                                    >
                                        <Copy className="h-5 w-5 text-gray-400 hover:text-purple-400 transition-colors" />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.button>
                    )}
                </motion.div>

                {/* Username Field */}
                <motion.div
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="relative"
                >
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-blue-400" />
                    </div>
                    <input
                        type="text"
                        name="username"
                        placeholder="Username"
                        className="w-full pl-10 py-4 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400 backdrop-blur-sm transition-all duration-300"
                        onChange={handleInputChanges}
                        value={currentUser.username}
                        ref={usernameRef}
                    />
                </motion.div>

                {/* Join Button */}
                <motion.button
                    type="submit"
                    disabled={status === USER_STATUS.ATTEMPTING_JOIN}
                    className="mt-2 w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl text-lg font-semibold text-white flex items-center justify-center gap-3 hover:from-purple-600 hover:to-pink-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 group"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                >
                    <motion.div
                        animate={status === USER_STATUS.ATTEMPTING_JOIN ? { rotate: 360 } : {}}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                        <Rocket className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </motion.div>
                    {status === USER_STATUS.ATTEMPTING_JOIN ? "Joining..." : "Join Room"}
                </motion.button>
            </form>

            {/* Generate Room ID Button */}
            <motion.button
                onClick={createNewRoomId}
                disabled={isGenerating}
                className="flex items-center gap-3 text-purple-400 hover:text-purple-300 transition-colors duration-300 group disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            >
                <motion.div
                    animate={isGenerating ? { rotate: 360 } : {}}
                    transition={{ duration: 1, repeat: isGenerating ? Infinity : 0 }}
                >
                    <Sparkles className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </motion.div>
                <span className="font-medium">
                    {isGenerating ? "Generating..." : "Create New Room"}
                </span>
            </motion.button>

            {/* Quick Stats */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex items-center gap-6 text-sm text-gray-400 mt-4"
            >
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span>Live Collaboration</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full" />
                    <span>Secure</span>
                </div>
            </motion.div>
        </motion.div>
    )
}

export default FormComponent