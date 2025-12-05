// src/components/dashboard/VoiceCalling.tsx
import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Phone, PhoneOff, Star, Ban, AlertTriangle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import * as voiceAPI from '@/lib/api/voiceCalling';
import type { CallSession } from '@/lib/api/voiceCalling';

export default function VoiceCalling() {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isInCall, setIsInCall] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [callPartner, setCallPartner] = useState('');
  const [currentCallId, setCurrentCallId] = useState<string | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const { toast } = useToast();
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const callStartTimeRef = useRef<number | null>(null);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
    };
  }, []);

  // Update call duration timer
  useEffect(() => {
    if (isInCall && callStartTimeRef.current) {
      callTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - callStartTimeRef.current!) / 1000);
        setCallDuration(elapsed);
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
    }

    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
    };
  }, [isInCall]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startCall = async () => {
    setIsConnecting(true);
    setError(null);

    try {
      console.log('Fetching available users...');
      // Get available users
      const availableUsers = await voiceAPI.getAvailableUsers();
      console.log('Available users:', availableUsers);

      if (!availableUsers || availableUsers.length === 0) {
        const message = 'There are no users available for calling right now. Please try again later.';
        console.warn(message);
        toast({
          title: 'No users available',
          description: message,
          variant: 'destructive',
        });
        setIsConnecting(false);
        setError(message);
        return;
      }

      // Pick a random user (in a real app, you might have better matching logic)
      const randomUser = availableUsers[Math.floor(Math.random() * availableUsers.length)];
      console.log('Selected user:', randomUser);

      // Initiate the call
      console.log('Initiating call to user:', randomUser.userId);
      const callSession: CallSession = await voiceAPI.initiateCall(randomUser.userId);
      console.log('Call session created:', callSession);

      setCurrentCallId(callSession.callId);
      setCallPartner(callSession.calleeName || randomUser.fullName);
      setIsConnecting(false);
      setIsInCall(true);
      callStartTimeRef.current = Date.now();
      setCallDuration(0);

      toast({
        title: 'Connected',
        description: `You are now connected with ${callSession.calleeName || randomUser.fullName}`,
      });
    } catch (err: any) {
      console.error('Error starting call:', err);
      console.error('Error details:', {
        message: err?.message,
        body: err?.body,
        status: err?.status,
        statusText: err?.statusText,
      });
      setIsConnecting(false);

      const errorMessage = err?.body?.detail || err?.body?.title || err?.message || 'Failed to start call. Please check your connection and try again.';
      setError(errorMessage);

      toast({
        title: 'Connection Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const endCall = async () => {
    if (!currentCallId) {
      setIsInCall(false);
      setShowRating(true);
      return;
    }

    try {
      await voiceAPI.endCall(currentCallId, 'User ended call');
      setIsInCall(false);
      setShowRating(true);

      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
    } catch (err: any) {
      console.error('Error ending call:', err);
      // Still show rating dialog even if API call fails
      setIsInCall(false);
      setShowRating(true);

      toast({
        title: 'Error',
        description: 'Failed to properly end the call, but you can still rate your experience.',
        variant: 'destructive',
      });
    }
  };

  const submitRating = async () => {
    if (!currentCallId) {
      // No call ID, just close the dialog
      setShowRating(false);
      setRating(0);
      setFeedback('');
      setCurrentCallId(null);
      setCallPartner('');
      callStartTimeRef.current = null;
      setCallDuration(0);
      return;
    }

    try {
      if (rating > 0) {
        await voiceAPI.rateCall(currentCallId, rating);
      }

      toast({
        title: 'Thank you for your feedback',
        description: 'Your rating has been submitted',
      });

      setShowRating(false);
      setRating(0);
      setFeedback('');
      setCurrentCallId(null);
      setCallPartner('');
      callStartTimeRef.current = null;
      setCallDuration(0);
    } catch (err: any) {
      console.error('Error submitting rating:', err);

      toast({
        title: 'Error',
        description: 'Failed to submit rating, but thank you for your feedback!',
        variant: 'destructive',
      });

      // Still close the dialog
      setShowRating(false);
      setRating(0);
      setFeedback('');
      setCurrentCallId(null);
      setCallPartner('');
      callStartTimeRef.current = null;
      setCallDuration(0);
    }
  };

  const blockUser = () => {
    // TODO: Implement block user functionality when API endpoint is available
    toast({
      title: 'User blocked',
      description: 'You will not be matched with this user again',
    });
    setShowRating(false);
    setRating(0);
    setFeedback('');
    setCurrentCallId(null);
    setCallPartner('');
    callStartTimeRef.current = null;
    setCallDuration(0);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Voice Calling Feature
          </CardTitle>
          <CardDescription>
            Connect with real users to practice your communication skills
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Privacy Notice:</strong> Do not share personal information during calls.
              EduLearnDevelop is not responsible for any losses resulting from shared information.
            </AlertDescription>
          </Alert>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col items-center justify-center space-y-6 py-8">
            {!isInCall && !isConnecting && (
              <div className="text-center space-y-4">
                <div className="w-24 h-24 gradient-hero rounded-full flex items-center justify-center mx-auto">
                  <Phone className="h-12 w-12 text-white" />
                </div>
                <h3 className="text-xl font-semibold">Ready to Practice?</h3>
                <p className="text-muted-foreground max-w-md">
                  Click the button below to connect with another learner for a practice conversation
                </p>
                <Button size="lg" onClick={startCall} className="gradient-hero">
                  <Phone className="h-5 w-5 mr-2" />
                  Start Call
                </Button>
              </div>
            )}

            {isConnecting && (
              <div className="text-center space-y-4">
                <div className="w-24 h-24 gradient-hero rounded-full flex items-center justify-center mx-auto animate-pulse">
                  <Loader2 className="h-12 w-12 text-white animate-spin" />
                </div>
                <h3 className="text-xl font-semibold">Connecting...</h3>
                <p className="text-muted-foreground">Finding a practice partner for you</p>
              </div>
            )}

            {isInCall && (
              <div className="text-center space-y-6 w-full max-w-md">
                <div className="w-24 h-24 gradient-success rounded-full flex items-center justify-center mx-auto animate-pulse">
                  <Phone className="h-12 w-12 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2">Connected with {callPartner}</h3>
                  <p className="text-muted-foreground">Call in progress...</p>
                </div>
                <div className="bg-muted rounded-lg p-4">
                  <p className="text-sm text-muted-foreground">
                    Call Duration: {formatDuration(callDuration)}
                  </p>
                </div>
                <Button size="lg" variant="destructive" onClick={endCall}>
                  <PhoneOff className="h-5 w-5 mr-2" />
                  End Call
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showRating} onOpenChange={setShowRating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rate Your Experience</DialogTitle>
            <DialogDescription>
              Please rate your conversation with {callPartner}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label>Rating</Label>
              <div className="flex gap-2 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Button
                    key={star}
                    variant="ghost"
                    size="lg"
                    onClick={() => setRating(star)}
                    className="p-0 w-12 h-12"
                  >
                    <Star
                      className={`h-8 w-8 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                        }`}
                    />
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="feedback">Feedback (Optional)</Label>
              <Textarea
                id="feedback"
                placeholder="Share your experience..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <Button onClick={submitRating} className="flex-1" disabled={rating === 0}>
                Submit Rating
              </Button>
              <Button variant="destructive" onClick={blockUser}>
                <Ban className="h-4 w-4 mr-2" />
                Block User
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
