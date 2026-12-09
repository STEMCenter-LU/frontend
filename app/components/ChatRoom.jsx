'use client';

import { useState, useEffect, useRef } from 'react';
import ReportButton from '@/app/components/ReportButton';

// tell the server this user has seen the chat, then let the navbar's unread count update
async function markRead(chatId) {
    const res = await fetch(`/api/groupchat/${chatId}/read`, { method: 'POST' }).catch(() => null);
    if (res?.ok) window.dispatchEvent(new Event('chat-read'));
}

export default function ChatRoom({ chatId, initialMessages, token, userId }) {
    const [messages, setMessages] = useState(initialMessages || []);
    const [inputText, setInputText] = useState('');
    const [isConnected, setIsConnected] = useState(false);
    const [selectedId, setSelectedId] = useState(null); // the message whose Report option is showing
    const wsRef = useRef(null);
    const messagesEndRef = useRef(null);

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Opening the chat marks it read, and so does every new message that arrives while it's open
    useEffect(() => {
        markRead(chatId);
    }, [chatId, messages.length]);

    // WebSocket Connection
    useEffect(() => {
        const baseUrl = process.env.NEXT_PUBLIC_ACCOUNT_SERVICE_URL || 'https://lamp.vops.cc';
        const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
        const wsProtocol = cleanBaseUrl.startsWith('https') ? 'wss://' : 'ws://';
        const host = cleanBaseUrl.replace(/^https?:\/\//, '');
        
        const wsUrl = `${wsProtocol}${host}/api/v1/groupchat/${chatId}/ws?token=${token}`;
        
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => setIsConnected(true);

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                
                if (data.type === 'new_message' && data.data) {
                    setMessages((prev) => {
                        // 1. If the real message is already in the list, do nothing
                        if (prev.some(m => m._id === data.data._id)) return prev;

                        // 2. Find the temporary optimistic message I just sent
                        // We match by the 'temp-' prefix AND the exact same text content
                        const tempIndex = prev.findIndex(m => 
                            m._id.startsWith('temp-') && m.content === data.data.content
                        );

                        if (tempIndex !== -1) {
                            // REPLACE the temp message with the real one from the server
                            const updated = [...prev];
                            updated[tempIndex] = data.data;
                            return updated;
                        }

                        // 3. Otherwise, it's a message from the other person
                        return [...prev, data.data];
                    });
                }
            } catch (err) {
                console.error('Failed to parse WebSocket message', err);
            }
        };

        ws.onclose = () => setIsConnected(false);
        ws.onerror = () => setIsConnected(false);

        return () => {
            if (ws.readyState === WebSocket.OPEN) ws.close();
        };
    }, [chatId, token]);

    // Handle Sending
    async function handleSend(e) {
        e.preventDefault();
        if (!inputText.trim()) return;

        const tempId = `temp-${Date.now()}`;
        const optimisticMessage = {
            _id: tempId,
            content: inputText.trim(),
            type: 'text',
            createdAt: new Date().toISOString(),
            author: { _id: userId, firstName: 'You' }, // Temp author object
        };

        // Add temp message immediately
        setMessages((prev) => [...prev, optimisticMessage]);
        setInputText('');

        try {
            const res = await fetch(`/api/groupchat/${chatId}/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: optimisticMessage.content })
            });

            if (!res.ok) {
                // Remove temp message if the server rejected it
                setMessages((prev) => prev.filter(m => m._id !== tempId));
                alert('Failed to send message.');
            }
        } catch (err) {
            setMessages((prev) => prev.filter(m => m._id !== tempId));
            console.error('Send error:', err);
        }
    }

    return (
        <div className="flex flex-col h-[60vh] border rounded-lg bg-surface shadow-sm">
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background">
                {messages.length === 0 && (
                    <p className="text-center text-muted text-sm mt-10">No messages yet. Say hi!</p>
                )}
                
                {messages.map((msg) => {
                    // Check if the message belongs to the current user using the ID
                    const isMe = msg.type !== 'system' && Boolean(userId) && Boolean(msg.author?._id) && String(msg.author._id) === String(userId);
                    const canReport = !isMe && msg.type !== 'system';
                    const isSelected = selectedId === msg._id;
                    
                    return (
                        <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            {/* clicking someone else's message shows its Report option, clicking again hides it */}
                            <div onClick={() => canReport && setSelectedId(isSelected ? null : msg._id)} className={`max-w-[75%] p-3 rounded-lg shadow-sm ${canReport ? 'cursor-pointer' : ''} ${isSelected ? 'ring-2 ring-primary/50' : ''} ${
                                isMe ? 'bg-primary text-on-primary' : 'bg-surface text-foreground border'
                            }`}>
                                {!isMe && msg.type !== 'system' && (
                                    <p className="text-xs font-bold mb-1 text-primary">
                                        {msg.author?.firstName} {msg.author?.lastName}
                                    </p>
                                )}
                                <p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>
                                <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-on-primary' : 'text-muted'}`}>
                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                                {isSelected && (
                                    // stop clicks here (and in the dialog) from toggling the message
                                    <div onClick={(e) => e.stopPropagation()} className="mt-2 pt-2 border-t text-right">
                                        <ReportButton type="message" targetId={msg._id} className="text-xs font-medium text-danger hover:underline cursor-pointer" />
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t bg-surface flex gap-2">
                <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={isConnected ? "Type a message..." : "Connecting..."}
                    className="flex-1 border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-background"
                    disabled={!isConnected}
                />
                <button 
                    type="submit" 
                    disabled={!isConnected || !inputText.trim()}
                    className="bg-primary text-on-primary px-4 py-2 rounded-md hover:bg-primary-hover disabled:bg-border disabled:cursor-not-allowed transition-colors"
                >
                    Send
                </button>
            </form>
            
            {!isConnected && (
                <div className="bg-highlight/30 text-foreground text-xs text-center p-2 border-t">
                    Connecting to chat server...
                </div>
            )}
        </div>
    );
}