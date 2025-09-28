import Vapi from "@vapi-ai/web";

const vapiInstance = new Vapi({
  apiKey: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY, // ✅ public key here
});

export default vapiInstance;