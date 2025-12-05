// Debug page for Voice Calling API
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import * as voiceAPI from '@/lib/api/voiceCalling';
import { OpenAPI } from '@/lib/api/generated/core/OpenAPI';

export default function VoiceCallDebug() {
    const [logs, setLogs] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);

    const addLog = (message: string) => {
        const timestamp = new Date().toLocaleTimeString();
        setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
        console.log(message);
    };

    const testConfig = () => {
        addLog('=== API Configuration ===');
        addLog(`Base URL: ${OpenAPI.BASE}`);
        addLog(`With Credentials: ${OpenAPI.WITH_CREDENTIALS}`);
        addLog(`Credentials: ${OpenAPI.CREDENTIALS}`);

        // Check for auth token
        const token = localStorage.getItem('authToken') || localStorage.getItem('token');
        if (token) {
            addLog(`Auth Token: ${token.substring(0, 20)}...`);
        } else {
            addLog('⚠️ No auth token found in localStorage!');
        }
    };

    const testAvailableUsers = async () => {
        setLoading(true);
        addLog('=== Testing Get Available Users ===');

        try {
            addLog('Calling getAvailableUsers()...');
            const users = await voiceAPI.getAvailableUsers();
            addLog(`Response received: ${JSON.stringify(users, null, 2)}`);
            addLog(`Number of users: ${users.length}`);

            if (users.length > 0) {
                addLog('✅ Users found!');
                users.forEach((user, index) => {
                    addLog(`User ${index + 1}: ${user.fullName} (${user.userId})`);
                });
            } else {
                addLog('⚠️ No users available');
            }
        } catch (error: any) {
            addLog(`❌ Error: ${error.message}`);
            addLog(`Error details: ${JSON.stringify(error, null, 2)}`);
        } finally {
            setLoading(false);
        }
    };

    const testWebRTCConfig = async () => {
        setLoading(true);
        addLog('=== Testing Get WebRTC Config ===');

        try {
            addLog('Calling getWebRTCConfig()...');
            const config = await voiceAPI.getWebRTCConfig();
            addLog(`Response: ${JSON.stringify(config, null, 2)}`);
            addLog(`Number of ICE servers: ${config.iceServers.length}`);
        } catch (error: any) {
            addLog(`❌ Error: ${error.message}`);
            addLog(`Error details: ${JSON.stringify(error, null, 2)}`);
        } finally {
            setLoading(false);
        }
    };

    const testUpdateAvailability = async () => {
        setLoading(true);
        addLog('=== Testing Update Availability ===');

        try {
            addLog('Setting availability to ONLINE...');
            await voiceAPI.updateAvailability(true);
            addLog('✅ Availability updated successfully');
        } catch (error: any) {
            addLog(`❌ Error: ${error.message}`);
            addLog(`Error details: ${JSON.stringify(error, null, 2)}`);
        } finally {
            setLoading(false);
        }
    };

    const clearLogs = () => {
        setLogs([]);
    };

    return (
        <div className="container mx-auto p-6 max-w-4xl">
            <Card>
                <CardHeader>
                    <CardTitle>Voice Calling API Debug Tool</CardTitle>
                    <CardDescription>
                        Test and debug the Voice Calling API integration
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        <Button onClick={testConfig} disabled={loading}>
                            Check Configuration
                        </Button>
                        <Button onClick={testAvailableUsers} disabled={loading}>
                            Test Get Available Users
                        </Button>
                        <Button onClick={testWebRTCConfig} disabled={loading}>
                            Test WebRTC Config
                        </Button>
                        <Button onClick={testUpdateAvailability} disabled={loading}>
                            Test Update Availability
                        </Button>
                        <Button onClick={clearLogs} variant="outline">
                            Clear Logs
                        </Button>
                    </div>

                    <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm h-96 overflow-y-auto">
                        {logs.length === 0 ? (
                            <div className="text-gray-500">Click a button above to start testing...</div>
                        ) : (
                            logs.map((log, index) => (
                                <div key={index} className="mb-1">
                                    {log}
                                </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
