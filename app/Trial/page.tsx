'use client'
import { Button } from '@/components/ui/button'
import { Mic, MicOff } from 'lucide-react'
import React, { useState } from 'react'

function page() {
  const [isMuted, setMuted] = useState(false);
  return (
    <div>
      {isMuted ? (
        <Button className='dark' variant={'destructive'} onClick={() => {setMuted(false)}}><MicOff/></Button>
      ):(
        <Button className='dark' onClick={() => {setMuted(true)}}><Mic/></Button>
      )}
    </div>
  )
}

export default page