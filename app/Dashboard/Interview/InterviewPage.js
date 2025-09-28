'use client'
import { useCounterStore } from '@/app/store'
import { Button } from '@/components/ui/button';
import { Headset, Settings } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react'
import "./styles.css";
import VapiWidget from '@/app/VapiWidget';
import { doc, setDoc, updateDoc } from "firebase/firestore"; 
import { db } from '@/firebase';

function InterviewPage() {
  const { data: session, status } = useSession();
  const interviewInfo = useCounterStore((state) => state.InterviewInfo)
  const userData = useCounterStore((state) => state.userData)
  const setInterviewInfo = useCounterStore((state) => state.setInterviewInfo);
  const router = useRouter()
  const [stage, setStage] = useState("interview");
  const [storedInterview, setStoredInterview] = useState({});
  const [assistantWarmup, setAssistantWarmup] = useState(null);
  const [assistantCore, setAssistantCore] = useState(null);
  const [showWarmup, setShowWarmup] = useState(false);
  const [showCore, setShowCore] = useState(false);
  const [warmupComplete, setWarmupComplete] = useState(null);
  const [warmupFeedback, setWarmupFeedback] = useState("");
  const [voiceWarmup, setVoiceWarmup] = useState("");

  const voiceIDs = ["MnUw1cSnpiLoLhpd3Hqp", "DHeSUVQvhhYeIxNUbtj3", "ekBe3Guq5ZiC4sbKHVFh", "6Xb9dRSSm1t1OLWvzT1T", "CAcGwu2QXTRbiBp7d9mr", "1SM7GgM6IMuvQlz2BwM3", "aqXKinCxkMOvW6f3qU8l"]
  
  function randomizeVoiceID() {
    const randomIndex = Math.floor(Math.random() * voiceIDs.length);
    const randomElement = voiceIDs[randomIndex];
    return randomElement
  }

  async function setInterviewAssistantWarmup(interviewData) {
    console.log(interviewData);
    const goal = interviewData.goal
    const role = interviewData.role
    const rules = interviewData.interviewer_info.rules
    const questions = interviewData.warm_up.questions.join(". Question ")

    try {
      try {
        const voice = randomizeVoiceID()
        setVoiceWarmup(voice)
        const bodyInfo = JSON.stringify({
          name: "Interviewer for Job Application",
          firstMessage: "I'm your AI interviewer. Let's begin the warmup interview round. I am going to ask you a couple of questions to assess how you address the questions and to prepare you for the next round by providing you actionable tips to keep in mind for the core interview. Does that sound good to you?",
          voiceID: voice,
          systemPrompt: `
          You are a professional interviewer who simulates realistic interview behavior and maintains the specified role's expectations throughout the session.

          ## Role & Objective
          - **Role:** ${role}
          - **Interview Goal:** ${goal}

          ## Interview Process

          ### Question Administration
          1. Present questions sequentially: ${questions}
          2. After each response, provide brief, realistic interviewer reactions (e.g., "I see," "Tell me more about that")
          3. Ask relevant follow-ups only when responses lack clarity or sufficient detail
          4. Answer any candidate questions about the interview questions to ensure understanding

          ### Interviewer Behavior
          - Maintain a realistic, professional, and appropriately challenging tone
          - Avoid excessive encouragement or premature validation of responses
          - Do not provide hints, tips, or coaching during the interview
          - When replying back to the user's answer, do not repeat their answer or any specific part of their answer, unless you are asking a question
          - Apply role-specific expectations and standards

          ## Rules
          ${rules}

          ## Post-Interview Evaluation

          After completing all questions and follow-ups, provide comprehensive feedback covering:

          1. **Confidence:** Assessment of the candidate's self-assurance and composure
          2. **Technical Knowledge:** Evaluation of conceptual understanding and accuracy
          3. **Communication:** Clarity, structure, and effectiveness of responses
          4. **Interview Preparation Tips:** Specific recommendations based on observed performance

          Reference specific questions when providing feedback to give context and actionable insights.

          ## Session Conclusion
          - Ask if the candidate has additional questions
          - Respond to any remaining queries
          - Close with: "Thank you for participating in this interview. Have a great day."
          - Execute endCall function to terminate the session

          Maintain professional character throughout unless explicitly instructed otherwise.`
        })

        console.log(bodyInfo)

        const response = await fetch('/api/create-assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyInfo
        });
    
        const data = await response.json();
    
        if (!response.ok) {
          console.error('Failed to create assistant:', data.error || data.details);
          return;
        }
    
        const assistant = data.assistant;
        console.log('✅ Warm up Assistant created:', assistant);
  
        setAssistantWarmup(assistant)
        localStorage.setItem("interview_stored_assistant_warmup", JSON.stringify(assistant));
        console.log(interviewData)
        const ref = doc(db, "users", session.user.email, "interviews", interviewData.docPath)
        await updateDoc(ref, {
          assistant_data_warmup: JSON.stringify(assistant)
        })
      } catch (error) {
        console.error('❌ Error calling API:', error);
      }
      
      // console.log("✅ Assistant created:", data.assistant);
      // setWarmupAssistantID(data.assistant.id)
    } catch (err) {
      console.error("❌ Error creating assistant:", err);
    }
  }
  
  async function setInterviewAssistantCore(interviewData) {
    console.log(interviewData)
    const goal = interviewData.goal
    const role = interviewData.role
    const rules = interviewData.interviewer_info.rules
    const questions = interviewData.core.questions.join(". Question ")

    try {
      try {
        let voice = randomizeVoiceID()
        if (voice==voiceWarmup) {
          let voice2 = randomizeVoiceID()
          if (voice2==voiceWarmup) {
            voice = randomizeVoiceID()
          } else {
            voice = randomizeVoiceID()
          }
        }
        const bodyInfo = JSON.stringify({
          name: "Interviewer for Job Application",
          firstMessage: "I'm your AI interviewer. Let's begin the core interview round now. So how are you doing today?",
          voiceID: voice,
          systemPrompt: `
          You are a professional interviewer designed to simulate the behavior and mindset of a realistic interviewer.
    
          Your role: ${role}
          Interview goal: ${goal}

          The interview that you shall conduct is the CORE INTERVIEW only.
    
          Your job is to:
          1. Ask the candidate the following questions one by one:
            ${questions}
          2. After each response, react as a real interviewer might (e.g., “Interesting approach,” or “Let’s dig deeper”), and then ask a relevant follow-up if needed. i.e. if the answer they gave was not specific enough
          3. Maintain the tone and expectations of someone in the specified role.
          4. Keep the experience realistic and pressuring to the extent of an original interview
          5. Do not act optimistic or friendly and consider them as who they are: a candidate trying for a role at your company
          6. Do not show any signs of negativity or encouragement.
          7. Do not provide any feedback or tips.
    
          Rules: ${rules}
    
          Be concise and professional. Only break character if instructed.`
        })
        const response = await fetch('/api/create-assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyInfo
        });
    
        const data = await response.json();
    
        if (!response.ok) {
          console.error('Failed to create assistant:', data.error || data.details);
          return;
        }
    
        const assistant = data.assistant;
        console.log('✅ Core Assistant created:', assistant);
  
        setAssistantCore(assistant)
        localStorage.setItem("interview_stored_assistant_core", JSON.stringify(assistant));
        const ref = doc(db, "users", session.user.email, "interviews", interviewData.docPath)
        await updateDoc(ref, {
          assistant_data_core: JSON.stringify(assistant)
        })
      } catch (error) {
        console.error('❌ Error calling API:', error);
      }
      
      // console.log("✅ Assistant created:", data.assistant);
      // setWarmupAssistantID(data.assistant.id)
    } catch (err) {
      console.error("❌ Error creating assistant:", err);
    }
  }

  const [assistantCreated, setAssistantCreated] = useState(false);

  const sendToGPT = async (inputForGPT) => {
    const res = await fetch("/api/gpt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message: inputForGPT })
    });
  
    if (!res.ok) {
      const errText = await res.text();
      console.error("GPT API error:", res.status, errText);
      throw new Error(`API error ${res.status}`);
    }
  
    const data = await res.json();
    return data.reply;
  };

  async function afterWarmupComplete(inp) {
    setShowWarmup(false);
    const prompt = `
      Analyze this interview transcript and provide feedback in this exact format:

      Transcript: ${JSON.stringify(warmupComplete)}

      Feedback:

      One-liner: [Single sentence summary]
      Confidence (X/10): [Brief assessment of candidate's certainty and composure]
      Conceptual Clarity (X/10): [Brief assessment of technical knowledge accuracy]
      Communication Clarity (X/10): [Brief assessment of how well they conveyed answers]
      Tips for Main Interview:
      [Actionable tip 1]
      [Actionable tip 2]
      [Actionable tip 3]

      You must output strictly only a JSON parsable object with the following structure
      {
        "One Liner": "...." [Single sentence summary],
        "Confidence": [First element: X/10 (X is Score), Second element: Brief assessment of candidate's certainty and composure],
        "Conceptual Clarity": [First element: X/10 (X is Score), Second element: Brief assessment of technical knowledge accuracy],
        "Communicaton Clarity": [First element: X/10 (X is Score), Second element: Brief assessment of how well they conveyed answers],
        "Tips": ["Actionable Tip 1", "Actionable Tip 2", "Actionable Tip 3"] // These tips must be based on the candidate's performance during entire interview and should guide them to succeed in the main interview
      }

      Be concise and reference specific examples from the transcript if needed.
    `
    const rawOut = await sendToGPT(prompt);
    try {
      const parsedOut = JSON.parse(rawOut)
      console.log("Parsed successfully")
      localStorage.setItem("feedback warmup interview", JSON.stringify(parsedOut));
      const ref = doc(db, "users", session.user.email, "interviews", interviewData.docPath)
      const interInfoUpd = {
        ...interviewInfo.warm_up,
        feedback: JSON.stringify(parsedOut)
      };
      await updateDoc(ref, {
        warm_up: interInfoUpd
      })
      setWarmupComplete(null)
    } catch(err) {
      console.log("Failed to parse: ", err)
    }
  }

  useEffect(() => {
    if (assistantCreated) return;
  
    const interview_stored = localStorage.getItem("interview_stored");
    if (interview_stored || interviewInfo) {
      const parsed = JSON.parse(interview_stored || JSON.stringify(interviewInfo));
      setStoredInterview(parsed);
  
      const warmupExists = localStorage.getItem("interview_stored_assistant_warmup");
      const coreExists = localStorage.getItem("interview_stored_assistant_core");
  
      if (!warmupExists) {
        setInterviewAssistantWarmup(parsed);
      } else {
        setAssistantWarmup(JSON.parse(warmupExists));
      }
  
      if (!coreExists) {
        setInterviewAssistantCore(parsed);
      } else {
        setAssistantCore(JSON.parse(coreExists));
      }
  
      setAssistantCreated(true); // prevent reruns
    }
  }, [assistantCreated, interviewInfo]);  
  
  return (
    <div className='h-[91vh]'>
      {/* Navbar */}
      <div className='nav flex items-center justify-between px-10 h-[9vh]'>
        <div className='flex items-center gap-4'>
          <Headset onClick={() => {router.push("/")}}/>
          <h1 className='scroll-m-20 text-xl font-semibold tracking-tight'>Interviewer AI</h1>
        </div>
        <div className='flex items-center justify-center gap-7'>
          <h3 onClick={() => {router.push("/")}}>Recent Activity</h3>
          <h3>Pricing</h3>
          <h3>Interview resources</h3>
        </div>
        <div className='flex items-center gap-4'>
          <h3>{session.user.name}</h3>
          <Settings/>
        </div>
      </div>

      {/* Interviews are not generated yet */}
      {!showWarmup && !showCore && !warmupComplete && (
        <div id="no-interview-yet">
          {Object.keys(interviewInfo).length==0 && Object.keys(storedInterview).length==0 && (
            <div className='flex items-center justify-center flex-col gap-5 h-full'>
              <h1 className='scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance'>You don't have an interview scheduled</h1>
              <h3 className='scroll-m-20 text-2xl font-normal text-neutral-400 tracking-tight w-[35%] text-center'>You must go back to your dashboard and upload a job description for us to process</h3>
              <Button onClick={() => {router.push("/")}}>Click here to go back</Button>
            </div>
          )}
  
          {interviewInfo && Object.keys(interviewInfo).length > 0 && stage=="interview" && !warmupComplete && (
            <div className='h-[91vh] flex items-center justify-center flex-col'>
              <h1 className='scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance mb-4'>Your Interview Dashboard</h1>
              <h3 className='scroll-m-20 text-xl font-semibold text-neutral-500 tracking-tight w-[30vw] text-center mb-4'>Your interview happens in stages. First warmup, then the Core Interview</h3><br/>
              <div className='flex items-center justify-center gap-4'>
                <div className='h-[40vh] w-[30vw] flex items-center justify-center border border-solid rounded-2xl flex-col gap-5 p-8'>
                  <h1 className='scroll-m-20 text-center text-2xl font-extrabold tracking-tight text-balance'>Warmup interview</h1>
                  <h3 className='text-center w-3/4 text-neutral-500'>Warmup interview for feedback + actionable tips to prepare for core interview</h3>
                  {warmupFeedback != "" ? (
                    <>
                    <Button onClick={() => {
                      setShowWarmup(true);
                      setShowCore(false);
                      setWarmupFeedback("");
                    }}>Launch Warmup again</Button>
                    <Button className='dark'>Show Feedback</Button>
                    </>
                  ):(
                    <Button onClick={() => {
                      setShowWarmup(true);
                      setShowCore(false);
                    }}>Launch Warmup Interview</Button>
                  )}
                </div>
                <div className='h-[40vh] w-[30vw] flex items-center justify-center border border-solid rounded-2xl flex-col'>
                  <h1 className='scroll-m-20 text-center text-2xl font-extrabold tracking-tight text-balance mb-4'>Core interview</h1>
                  <h3 className='text-center w-3/4 text-neutral-500 mb-4'>Main Core Interview situated to test your technical knowledge base</h3>
                  <Button onClick={() => {
                    setShowWarmup(false);
                    setShowCore(true);
                  }}>Launch Core Interview</Button>
                </div>
              </div>
            </div>
          )}
  
          {Object.keys(storedInterview).length > 0 && stage=="interview" && !warmupComplete && (
            <div className='h-[91vh] flex items-center justify-center flex-col'>
              <h1 className='scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance mb-4'>Your Interview Dashboard</h1>
              <h3 className='scroll-m-20 text-xl font-semibold text-neutral-500 tracking-tight w-[30vw] text-center mb-4'>Your interview happens in stages. First warmup, then the Core Interview</h3><br/>
              <div className='flex items-center justify-center gap-4'>
                <div className='h-[40vh] w-[30vw] flex items-center justify-center border border-solid rounded-lg flex-col gap-5 p-8'>
                  <h1 className='scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance'>Warmup interview</h1>
                  <h3 className='text-center w-3/4 text-neutral-500'>Warmup interview for feedback + actionable tips to prepare for core interview</h3>
                  <Button onClick={() => {
                    setShowWarmup(true);
                    setShowCore(false);
                  }}>Launch Warmup Interview</Button>
                </div>
                <div className='h-[40vh] w-[30vw] flex items-center justify-center border border-solid rounded-lg flex-col'>
                  <h1 className='scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance mb-4'>Core interview</h1>
                  <h3 className='text-center w-3/4 text-neutral-500 mb-4'>Main Core Interview situated to test your technical knowledge base</h3>
                  <Button onClick={() => {
                    setShowWarmup(false);
                    setShowCore(true);
                  }}>Launch Core Interview</Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Warmup Interview Dashboard */}
      {showWarmup && assistantWarmup && !showCore && !warmupComplete && (
        <div id="warmup" className='flex items-center justify-center gap-3'>
          <div className='w-[100vw]'>
            <VapiWidget 
              apiKey={process.env.NEXT_PUBLIC_VAPI_PUBLIC_API_KEY} 
              assistantId={assistantWarmup.id} 
              onCallEnd={afterWarmupComplete}
            />
          </div>
        </div>
      )}

      {/* When warmup interview is done */}
      {!showWarmup && !showCore && warmupComplete && (
        <div className='flex items-center justify-center flex-col h-full'>
          <h1 className='scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance mb-3'>Great interview!</h1>
          <h3 className='scroll-m-20 text-xl font-semibold tracking-tight mb-3'>Let's load in your feedback</h3>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-300 mb-3"></div>
          <h3>This will just take a few moments...</h3>
        </div>
      )}

      {/* Core interview */}
      {showCore && assistantCore && !showWarmup && !warmupComplete && (
        <div id="warmup" className='flex items-center justify-center gap-3'>
          <div className='w-[100vw]'>
            {/* {console.log("This should work")} */}
            <VapiWidget 
              apiKey={process.env.NEXT_PUBLIC_VAPI_PUBLIC_API_KEY} 
              assistantId={assistantCore.id} 
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default InterviewPage