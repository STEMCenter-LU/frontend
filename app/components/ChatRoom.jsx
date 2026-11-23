'use client';

import { useState, useEffect, useRef } from 'react';

export default function ChatRoom({ chatId, initialMessages, token }) {
    const [messages, setMessages] = useState(initialMessages || []);
    const [inputText, setInputText] = useState('');
    const [isConnected, setIsConnected] = useState(false);
    const wsRef = useRef(null);
    const messagesEndRef = useRef(null);

    // Auto-scroll to the bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // WebSocket Connection Setup
    useEffect(() => {
        // 1. Safely construct the WebSocket URL
        const baseUrl = process.env.NEXT_PUBLIC_ACCOUNT_SERVICE_URL || 'https://lamp.vops.cc';
        const cleanBaseUrl = baseUrl.replace(/\/+$/, ''); // Remove trailing slash
        const wsProtocol = cleanBaseUrl.startsWith('https') ? 'wss://' : 'ws://';
        const host = cleanBaseUrl.replace(/^https?:\/\//, '');
        
        // 2. Append the token to the URL query string
        const wsUrl = `${wsProtocol}${host}/api/v1/groupchat/${chatId}/ws?token=${token}`;
        
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log('WebSocket connected');
            setIsConnected(true);
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                // Listen for new messages from the backend
                if (data.type === 'new_message' && data.data) {
                    setMessages((prev) => {
                        // Prevent duplicates if the optimistic update already added it
                        if (prev.some(m => m._id === data.data._id)) return prev;
                        return [...prev, data.data];
                    });
                }
            } catch (err) {
                console.error('Failed to parse WebSocket message', err);
            }
        };

        ws.onclose = () => {
            console.log('WebSocket disconnected');
            setIsConnected(false);
        };

        ws.onerror = (err) => {
            console.error('WebSocket error', err);
            setIsConnected(false);
        };

        // Cleanup on unmount
        return () => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.close();
            }
        };
    }, [chatId, token]);

    // Handle Sending Messages
    async function handleSend(e) {
        e.preventDefault();
        if (!inputText.trim()) return;

        const tempId = `temp-${Date.now()}`;
        const optimisticMessage = {
            _id: tempId,
            content: inputText.trim(),
            type: 'text',
            createdAt: new Date().toISOString(),
            author: { firstName: 'You' }, // Placeholder for optimistic UI
        };

        // Optimistically add to UI immediately
        setMessages((prev) => [...prev, optimisticMessage]);
        setInputText('');

        try {
            // Send to our Next.js proxy route
            const res = await fetch(`/api/groupchat/${chatId}/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: optimisticMessage.content })
            });

            if (!res.ok) {
                // Revert if it fails
                setMessages((prev) => prev.filter(m => m._id !== tempId));
                alert('Failed to send message.');
            }
        } catch (err) {
            setMessages((prev) => prev.filter(m => m._id !== tempId));
            console.error('Send error:', err);
        }
    }

    return (
        <div className="flex flex-col h-[60vh] border rounded-lg bg-white shadow-sm">
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                {messages.length === 0 && (
                    <p className="text-center text-gray-400 text-sm mt-10">No messages yet. Say hi!</p>
                )}
                
                {messages.map((msg) => {
                    // Determine if the message is from the current user
                    const isMe = msg.author?.firstName === 'You' || msg._id?.startsWith('temp-');
                    
                    return (
                        <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[75%] p-3 rounded-lg shadow-sm ${
                                isMe ? 'bg-blue-600 text-white' : 'bg-white text-gray-900 border'
                            }`}>
                                {!isMe && (
                                    <p className="text-xs font-bold mb-1 text-blue-600">
                                        {msg.author?.firstName} {msg.author?.lastName}
                                    </p>
                                )}
                                <p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>
                                <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSend} className="p-3 border-t bg-white flex gap-2">
                <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={isConnected ? "Type a message..." : "Connecting..."}
                    className="flex-1 border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    disabled={!isConnected}
                />
                <button 
                    type="submit" 
                    disabled={!isConnected || !inputText.trim()}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                    Send
                </button>
            </form>
            
            {/* Connection Status */}
            {!isConnected && (
                <div className="bg-yellow-50 text-yellow-700 text-xs text-center p-2 border-t">
                    Connecting to chat server...
                </div>
            )}
        </div>
    );
}