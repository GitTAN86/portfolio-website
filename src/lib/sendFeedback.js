import emailjs from "@emailjs/browser";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

const FIRESTORE_FALLBACK_TIMEOUT_MS = 2500;

// One way to send a visitor's message, used by the gate's postcard and the
// message dialog: EmailJS delivers it, and a copy is kept in Firestore when
// it is available. If EmailJS fails (e.g. blocked or service error), falls back
// to Firestore and only rejects if both fail.
export async function sendFeedback({ name, email, message }) {
  let emailError = null;
  try {
    await emailjs.send(
      "service_portfolio_bahman",
      "template_27ket2s",
      { from_name: name, from_email: email, message },
      "ic3wP678PlaFs5XEg"
    );
  } catch (error) {
    emailError = error;
    console.warn("EmailJS delivery failed, falling back to Firestore:", error);
  }

  if (db) {
    const savePromise = addDoc(collection(db, "feedback"), {
      name,
      email,
      message,
      timestamp: serverTimestamp(),
    });
    if (emailError) {
      await Promise.race([
        savePromise,
        new Promise((_, reject) => setTimeout(() => reject(emailError), FIRESTORE_FALLBACK_TIMEOUT_MS)),
      ]);
      return;
    }
    // The copy is not awaited when EmailJS already delivered the message.
    savePromise.catch((error) => console.warn("Feedback copy not saved:", error));
    return;
  }

  if (emailError) throw emailError;
}
