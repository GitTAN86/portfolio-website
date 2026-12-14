import emailjs from "@emailjs/browser";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

// One way to send a visitor's message, used by the gate's postcard and the
// message dialog: EmailJS delivers it, and a copy is kept in Firestore when
// it is available. Rejects when EmailJS fails, so the caller can say so.
export async function sendFeedback({ name, email, message }) {
  await emailjs.send(
    "service_portfolio_bahman",
    "template_27ket2s",
    { from_name: name, from_email: email, message },
    "ic3wP678PlaFs5XEg"
  );
  // The copy is not awaited: Firestore waits for the server before it
  // settles, and the message is already delivered.
  if (db) {
    addDoc(collection(db, "feedback"), { name, email, message, timestamp: serverTimestamp() }).catch((error) =>
      console.warn("Feedback copy not saved:", error)
    );
  }
}
