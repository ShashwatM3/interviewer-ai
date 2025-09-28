import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const body = await req.json();
  const message = body.message;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4",
        messages: [{ role: "user", content: message }]
      })
    });

    const data = await response.json();
    // console.log("🔍 OpenAI Raw Response:", JSON.stringify(data, null, 2));
    const reply = data.choices?.[0]?.message?.content || "No reply";

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("OpenAI error", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}


// import { NextResponse } from 'next/server';

// export async function POST(req: Request) {
//   const body = await req.json();
//   const message = body.message;

//   try {
//     const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
//       method: "POST",
//       headers: {
//         "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
//         "Content-Type": "application/json",
//         "HTTP-Referer": "https://yourdomain.com", // replace with your domain
//         "X-Title": "Your App Name"               // optional: name of your app
//       },
//       body: JSON.stringify({
//         model: "openai/gpt-4", // OR another OpenRouter-supported model
//         messages: [{ role: "user", content: message }]
//       })
//     });

//     const data = await response.json();
//     const reply = data.choices?.[0]?.message?.content || "No reply";

//     return NextResponse.json({ reply });
//   } catch (error) {
//     console.error("OpenRouter error", error);
//     return NextResponse.json({ error: "Internal error" }, { status: 500 });
//   }
// }
