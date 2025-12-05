/* Thin wrapper around generated VoiceCallService to provide normalized frontend shapes */
import './config'; // Initialize API configuration
import { VoiceCallService } from './generated/services/VoiceCallService';
import type { AvailableUserDto } from './generated/models/AvailableUserDto';
import type { CallSessionDto } from './generated/models/CallSessionDto';
import type { CallHistoryDto } from './generated/models/CallHistoryDto';
import type { IceServerConfigDto } from './generated/models/IceServerConfigDto';
import type { InitiateCallCommand } from './generated/models/InitiateCallCommand';
import type { UpdateAvailabilityCommand } from './generated/models/UpdateAvailabilityCommand';
import { AvailabilityStatus } from './generated/models/AvailabilityStatus';


// Frontend-friendly types
export interface AvailableUser {
    userId: string;
    fullName: string;
    avatarUrl?: string | null;
    preferredLanguage?: string | null;
    status: 'online' | 'offline' | 'busy';
    lastActiveAt?: string;
}

export interface CallSession {
    callId: string;
    callerId?: string | null;
    callerName?: string | null;
    calleeId?: string | null;
    calleeName?: string | null;
    status: 'pending' | 'ringing' | 'active' | 'ended' | 'rejected';
    initiatedAt?: string;
    acceptedAt?: string;
    endedAt?: string;
    durationSeconds?: number | null;
    topicId?: string | null;
    topicTitle?: string | null;
}

export interface CallHistory {
    callId: string;
    partnerName: string;
    partnerAvatar?: string | null;
    duration: number;
    rating?: number | null;
    date: string;
    status: string;
}

export interface WebRTCConfig {
    iceServers: Array<{
        urls: string | string[];
        username?: string | null;
        credential?: string | null;
    }>;
}

/**
 * Get list of online users available for calls
 */
export async function getAvailableUsers(
    preferredLanguage?: string,
    search?: string
): Promise<AvailableUser[]> {
    try {
        const response = await VoiceCallService.getApiV1CallsAvailableUsers(
            preferredLanguage,
            search
        );

        // Ensure we always have an array
        const users: AvailableUserDto[] = Array.isArray(response) ? response : [];

        if (users.length === 0) {
            console.warn('No available users returned from API');
            return [];
        }

        return users.map((user) => ({
            userId: user.userId ?? '',
            fullName: user.fullName ?? 'Unknown User',
            avatarUrl: user.avatarUrl ?? undefined,
            preferredLanguage: user.preferredLanguage ?? undefined,
            status: mapAvailabilityStatus(user.status),
            lastActiveAt: user.lastActiveAt,
        }));
    } catch (error: any) {
        console.error('Error fetching available users:', error);
        // Return empty array instead of throwing to prevent UI crash
        return [];
    }
}

/**
 * Search users by name and language preferences
 */
export async function searchUsers(
    searchTerm?: string,
    language?: string
): Promise<AvailableUser[]> {
    try {
        const response = await VoiceCallService.getApiV1CallsSearchUsers(
            searchTerm,
            language
        );

        // Ensure we always have an array
        const users: AvailableUserDto[] = Array.isArray(response) ? response : [];

        return users.map((user) => ({
            userId: user.userId ?? '',
            fullName: user.fullName ?? 'Unknown User',
            avatarUrl: user.avatarUrl ?? undefined,
            preferredLanguage: user.preferredLanguage ?? undefined,
            status: mapAvailabilityStatus(user.status),
            lastActiveAt: user.lastActiveAt,
        }));
    } catch (error: any) {
        console.error('Error searching users:', error);
        return [];
    }
}

/**
 * Update user's availability status (online/offline)
 */
export async function updateAvailability(
    isAvailable: boolean
): Promise<void> {
    try {
        const command: UpdateAvailabilityCommand = {
            status: isAvailable ? AvailabilityStatus.ONLINE : AvailabilityStatus.OFFLINE,
        };

        await VoiceCallService.putApiV1CallsAvailability(command);
    } catch (error: any) {
        console.error('Error updating availability:', error);
        throw error;
    }
}

/**
 * Initiate a voice call to another user
 */
export async function initiateCall(
    calleeId: string,
    topicId?: string
): Promise<CallSession> {
    try {
        const command: InitiateCallCommand = {
            calleeId,
            topicId,
        };

        const session: CallSessionDto = await VoiceCallService.postApiV1CallsInitiate(command);

        return mapCallSession(session);
    } catch (error: any) {
        console.error('Error initiating call:', error);
        throw error;
    }
}

/**
 * Respond to a call invitation (accept/reject)
 */
export async function respondToCall(
    callId: string,
    accept: boolean
): Promise<CallSession> {
    try {
        const session: CallSessionDto = await VoiceCallService.postApiV1CallsRespond(
            callId,
            accept
        );

        return mapCallSession(session);
    } catch (error: any) {
        console.error('Error responding to call:', error);
        throw error;
    }
}

/**
 * End an active call
 */
export async function endCall(callId: string, reason?: string): Promise<void> {
    try {
        await VoiceCallService.postApiV1CallsEnd(callId, reason);
    } catch (error: any) {
        console.error('Error ending call:', error);
        throw error;
    }
}

/**
 * Rate a completed call (1-5 stars)
 */
export async function rateCall(callId: string, rating: number): Promise<void> {
    try {
        if (rating < 1 || rating > 5) {
            throw new Error('Rating must be between 1 and 5');
        }

        await VoiceCallService.postApiV1CallsRate(callId, rating);
    } catch (error: any) {
        console.error('Error rating call:', error);
        throw error;
    }
}

/**
 * Get call history with pagination and filters
 */
export async function getCallHistory(opts?: {
    pageNumber?: number;
    pageSize?: number;
    fromDate?: string;
    toDate?: string;
}): Promise<CallHistory[]> {
    try {
        const pageNumber = opts?.pageNumber ?? 1;
        const pageSize = opts?.pageSize ?? 20;

        const response = await VoiceCallService.getApiV1CallsHistory(
            pageNumber,
            pageSize,
            opts?.fromDate,
            opts?.toDate
        );

        // Ensure we always have an array
        const history: CallHistoryDto[] = Array.isArray(response) ? response : [];

        return history.map((call) => ({
            callId: call.callId ?? '',
            partnerName: call.otherPartyName ?? 'Unknown',
            partnerAvatar: undefined, // Not available in API
            duration: call.durationSeconds ?? 0,
            rating: call.callQualityRating ?? undefined,
            date: call.initiatedAt ?? new Date().toISOString(),
            status: String(call.status ?? 'completed'),
        }));
    } catch (error: any) {
        console.error('Error fetching call history:', error);
        return [];
    }
}

/**
 * Get WebRTC ICE server configuration (STUN only)
 */
export async function getWebRTCConfig(): Promise<WebRTCConfig> {
    try {
        const config: IceServerConfigDto = await VoiceCallService.getApiV1CallsWebrtcConfig();

        return {
            iceServers: (config.iceServers ?? []).map((server) => ({
                urls: server.urls ?? [],
                username: server.username ?? undefined,
                credential: server.credential ?? undefined,
            })),
        };
    } catch (error: any) {
        console.error('Error fetching WebRTC config:', error);
        throw error;
    }
}

// Helper functions
function mapAvailabilityStatus(status?: AvailabilityStatus): 'online' | 'offline' | 'busy' {
    switch (status) {
        case AvailabilityStatus.ONLINE:
            return 'online';
        case AvailabilityStatus.BUSY:
            return 'busy';
        case AvailabilityStatus.OFFLINE:
        default:
            return 'offline';
    }
}

function mapCallSession(session: CallSessionDto): CallSession {
    return {
        callId: session.callId ?? '',
        callerId: session.callerId ?? undefined,
        callerName: session.callerName ?? undefined,
        calleeId: session.calleeId ?? undefined,
        calleeName: session.calleeName ?? undefined,
        status: mapCallStatus(session.status),
        initiatedAt: session.initiatedAt ?? undefined,
        acceptedAt: session.acceptedAt ?? undefined,
        endedAt: session.endedAt ?? undefined,
        durationSeconds: session.durationSeconds ?? undefined,
        topicId: session.topicId ?? undefined,
        topicTitle: session.topicTitle ?? undefined,
    };
}

function mapCallStatus(status?: any): 'pending' | 'ringing' | 'active' | 'ended' | 'rejected' {
    const statusStr = String(status ?? '').toLowerCase();

    if (statusStr.includes('pending')) return 'pending';
    if (statusStr.includes('ringing')) return 'ringing';
    if (statusStr.includes('active') || statusStr.includes('progress')) return 'active';
    if (statusStr.includes('reject')) return 'rejected';
    if (statusStr.includes('end')) return 'ended';

    return 'pending';
}

export default {
    getAvailableUsers,
    searchUsers,
    updateAvailability,
    initiateCall,
    respondToCall,
    endCall,
    rateCall,
    getCallHistory,
    getWebRTCConfig,
};
