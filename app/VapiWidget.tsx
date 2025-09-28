import React, { useState, useEffect, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import { Button } from '@/components/ui/button';
import { Mic } from 'lucide-react';
import { MicOff } from 'lucide-react';
import { toast } from 'sonner';

type TranscriptMessage = {
  role: string;
  text: string;
};

interface VapiWidgetProps {
  apiKey: string;
  assistantId: string;
  config?: Record<string, unknown>;
  onCallEnd: React.Dispatch<React.SetStateAction<TranscriptMessage[]>>;
}

const VapiWidget: React.FC<VapiWidgetProps> = ({ 
  apiKey,
  assistantId, 
  onCallEnd,
  config = {} 
}) => {
  const [vapi, setVapi] = useState<Vapi | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [whoIsSpeaking, setWhoIsSpeaking] = useState<'user' | 'assistant' | null>(null);
  const [transcript, setTranscript] = useState<Array<{role: string, text: string}>>([]);
  const [showTranscript, setShowTranscript] = useState(false);
  const transcriptRef = useRef(transcript);

  useEffect(() => {
    // Replace MockVapi with: const vapiInstance = new Vapi(apiKey);
    const vapiInstance = new Vapi(apiKey);
    setVapi(vapiInstance);

    console.log(vapiInstance)

    vapiInstance.on('call-start', () => {
      setIsConnected(true);
    });

    vapiInstance.on('call-end', () => {
      setIsConnected(false);
      setIsSpeaking(false);
      setWhoIsSpeaking(null);
      console.log("Call ended. Sending transcript:", transcriptRef.current);
      onCallEnd(transcriptRef.current);
    });

    vapiInstance.on('speech-start', () => {
      // console.log("Bro is speaking");
      setIsSpeaking(true);
      setWhoIsSpeaking('user'); // User is speaking
    });

    vapiInstance.on('speech-end', () => {
      // console.log("Bro stopped speaking");
      setIsSpeaking(false);
      setWhoIsSpeaking(null);
    });

    vapiInstance.on('message', (message: any) => {
      if (message.type === 'transcript') {
        setTranscript(prev => [...prev, {
          role: message.role,
          text: message.transcript
        }]);
        
        // Set who is speaking based on the message role
        if (message.role === 'assistant') {
          setWhoIsSpeaking('assistant');
        }
      }
    });

    vapiInstance.on('error', (error: any) => {
      console.error('Vapi error:', error);
    });

    return () => {
      vapiInstance?.stop();
    };
  }, [apiKey]);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  const startCall = () => {
    toast("Starting call...");
    vapi?.start(assistantId);
  };

  const endCall = () => {
    vapi?.stop();
  };

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  return (
    <div className="h-[90vh] bg-black text-white font-sans flex flex-col relative">
      {/* Main video area */}
      <div className="flex-1 flex gap-2 p-4 relative">
        {/* Assistant video panel */}
        <div className={`flex-1 bg-gray-900 rounded-xl relative flex flex-col justify-center items-center border-2 ${
          whoIsSpeaking === 'assistant' ? 'border-white' : 'border-slate-500'
        }`}>
          {/* Status indicator */}
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-60 px-3 py-1 rounded-2xl text-xs text-white">
            {whoIsSpeaking === 'assistant' ? 'Currently Speaking' : 'Not speaking'}
          </div>

          {/* Avatar */}
          <div className="w-30 h-30 rounded-full bg-yellow-400 flex items-center justify-center mb-4 bg-cover">
            <span className="text-5xl font-bold text-gray-800">
              🤖
            </span>
          </div>

          {/* Name */}
          <div className="absolute bottom-4 left-4 text-base font-medium">
            Bob - Your Interviewer
          </div>
        </div>

        {/* User video panel */}
        <div className={`flex-1 bg-gray-900 rounded-xl relative flex flex-col justify-center items-center ${
          whoIsSpeaking === 'user' ? 'border-2 border-blue-600' : ''
        }`}>
          {/* User avatar */}
          <div className="w-30 h-30 rounded-full bg-blue-600 flex items-center justify-center mb-4">
            <span className="text-5xl font-bold text-white">
              S
            </span>
          </div>

          {/* Name */}
          <div className="absolute bottom-4 left-4 text-base font-medium">
            You: Shashwat Mahalanobis
          </div>
        </div>

        {/* Transcript panel */}
        {showTranscript && (
          <div className="absolute top-4 right-4 w-80 h-full bg-gray-600 bg-opacity-95 rounded-xl p-4 backdrop-blur-sm z-10">
            <div className="flex justify-between items-center mb-4 border-b border-gray-500 pb-2">
              <h3 className="m-0 text-base">Transcript</h3>
              <button
                onClick={() => setShowTranscript(false)}
                className="bg-transparent border-none text-white cursor-pointer text-xl hover:opacity-70"
              >
                ×
              </button>
            </div>
            
            <div className="h-full overflow-y-auto scrollbar-thin">
              {transcript.length === 0 ? (
                <p className="text-gray-400 text-sm">
                  Conversation will appear here...
                </p>
              ) : (
                transcript.map((msg, i) => (
                  <div 
                    key={i} 
                    className={`mb-3 p-2 rounded-lg text-sm ${
                      msg.role === 'user' ? 'bg-blue-600' : 'bg-gray-500'
                    }`}
                  >
                    <div className="font-bold mb-1 text-xs opacity-80">
                      {msg.role === 'user' ? 'You' : 'Assistant'}
                    </div>
                    <div>{msg.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="bg-gray-800 p-4 flex justify-between items-center border-t border-gray-700">
        {/* Time and call info */}
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <span>{getCurrentTime()}</span>
          <span>|</span>
          <span>Call</span>
        </div>

        {/* Center controls */}
        <div className="flex gap-2 items-center">
          <Button
            onClick={isConnected ? endCall : startCall}
            className={`${
              isConnected ? 'bg-white text-black' : 'bg-black text-white'
            } border-none rounded-lg px-6 py-3 text-sm font-medium cursor-pointer flex items-center gap-2 transition-transform duration-200 hover:scale-105`}
          >
            {isConnected ? 'End Call' : 'Start Call'}
          </Button>
          {vapi && vapi.isMuted() ? (
            <Button 
              className="dark" 
              variant="destructive" 
              onClick={() => vapi.setMuted(false)}
            >
              <MicOff />
            </Button>
          ) : (
            <Button 
              className="dark" 
              onClick={() => vapi?.setMuted(true)}
            >
              <Mic />
            </Button>
          )}
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className={`${
              showTranscript ? 'bg-blue-600' : 'bg-gray-700'
            } text-white border-none rounded-lg px-4 py-2 text-xs cursor-pointer flex items-center gap-2 hover:opacity-80`}
          >
            <span className="text-base">📝</span>
            Open Transcript
          </button>
        </div>
      </div>
    </div>
  );
};

export default VapiWidget;