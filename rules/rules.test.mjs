// Runs firestore.rules and storage.rules in the Firebase emulators: `npm test` in this folder.
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, addDoc, collection, Timestamp } from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

const EDITOR = 'editor-uid', MANAGER = 'manager-uid', STRANGER = 'stranger-uid', VIEWER = 'viewer-uid';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-portfolio',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8180 },
    storage: { rules: readFileSync(new URL('../storage.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9199 },
  });
});
after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', EDITOR), { role: 'super_admin', email: 'a@example.com' });
    await setDoc(doc(db, 'users', MANAGER), { role: 'content_manager' });
    await setDoc(doc(db, 'users', VIEWER), { role: 'viewer' });
    for (const id of ['line', 'line_draft', 'line_previous', 'main']) await setDoc(doc(db, 'content', id), page());
    await setDoc(doc(db, 'feedback', 'f1'), { name: 'A visitor', email: 'v@example.com', message: 'Hi' });
    await setDoc(doc(db, 'visits', 'v1'), { userAgent: 'x' });
    await setDoc(doc(db, 'changelog', 'c1'), { action: 'publish' });
    await uploadBytes(ref(ctx.storage(), 'media/old.webp'), new Uint8Array([1]), { contentType: 'image/webp' });
    await uploadBytes(ref(ctx.storage(), 'cv/old.pdf'), new Uint8Array([1]), { contentType: 'application/pdf' });
  });
});

const page = (extra = {}) => ({ json: '{"en":{}}', updated: Timestamp.now(), ...extra });
const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext());
const db = (uid) => as(uid).firestore();
const bucket = (uid) => as(uid).storage();

// --- Firestore: the public page -------------------------------------------
test('anyone can read the published page', () => assertSucceeds(getDoc(doc(db(), 'content', 'line'))));
test('a visitor cannot read the draft or the previous version', async () => {
  await assertFails(getDoc(doc(db(), 'content', 'line_draft')));
  await assertFails(getDoc(doc(db(), 'content', 'line_previous')));
});
test('a visitor cannot read the old site content', () => assertFails(getDoc(doc(db(), 'content', 'main'))));
test('nobody can list the content collection', async () => {
  await assertFails(getDocs(collection(db(), 'content')));
  await assertFails(getDocs(collection(db(EDITOR), 'content')));
});
test('a visitor cannot change the page', () => assertFails(setDoc(doc(db(), 'content', 'line'), page())));

// --- Firestore: editing -----------------------------------------------------
test('an editor can save the draft, publish and keep the previous version', async () => {
  for (const id of ['line_draft', 'line', 'line_previous']) await assertSucceeds(setDoc(doc(db(EDITOR), 'content', id), page()));
});
test('a content manager can edit too', () => assertSucceeds(setDoc(doc(db(MANAGER), 'content', 'line_draft'), page())));
test('an editor can read the draft', () => assertSucceeds(getDoc(doc(db(EDITOR), 'content', 'line_draft'))));
test('a signed-in user without an editing role cannot edit or read drafts', async () => {
  for (const uid of [STRANGER, VIEWER]) {
    await assertFails(setDoc(doc(db(uid), 'content', 'line'), page()));
    await assertFails(getDoc(doc(db(uid), 'content', 'line_draft')));
  }
});
test('an editor cannot write other content documents', async () => {
  await assertFails(setDoc(doc(db(EDITOR), 'content', 'main'), page()));
  await assertFails(setDoc(doc(db(EDITOR), 'content', 'anything'), page()));
});
test('a saved page must be exactly json and updated, of the right types and size', async () => {
  const d = doc(db(EDITOR), 'content', 'line');
  await assertFails(setDoc(d, page({ extra: 'x' })));
  await assertFails(setDoc(d, { json: '{}' }));
  await assertFails(setDoc(d, { updated: Timestamp.now() }));
  await assertFails(setDoc(d, page({ json: 42 })));
  await assertFails(setDoc(d, page({ json: '' })));
  await assertFails(setDoc(d, page({ updated: '2026-12-28' })));
  await assertFails(setDoc(d, page({ json: 'x'.repeat(1000000) })));
});
test('nobody can delete the page', () => assertFails(deleteDoc(doc(db(EDITOR), 'content', 'line'))));

// --- Firestore: private collections ----------------------------------------
test('nobody can give themselves an editing role', async () => {
  await assertFails(setDoc(doc(db(STRANGER), 'users', STRANGER), { role: 'super_admin' }));
  await assertFails(setDoc(doc(db(VIEWER), 'users', VIEWER), { role: 'super_admin' }));
  await assertFails(setDoc(doc(db(EDITOR), 'users', STRANGER), { role: 'super_admin' }));
});
test('admin accounts, messages, visits and the changelog are closed to every client', async () => {
  for (const uid of [undefined, STRANGER, EDITOR]) {
    await assertFails(getDocs(collection(db(uid), 'users')));
    await assertFails(getDoc(doc(db(uid), 'users', EDITOR)));
    await assertFails(getDocs(collection(db(uid), 'feedback')));
    await assertFails(getDocs(collection(db(uid), 'visits')));
    await assertFails(getDocs(collection(db(uid), 'changelog')));
    await assertFails(addDoc(collection(db(uid), 'feedback'), { message: 'x' }));
    await assertFails(addDoc(collection(db(uid), 'visits'), { userAgent: 'x' }));
  }
});

// --- Storage -------------------------------------------------------------------
const bytes = (n = 8) => new Uint8Array(n);
test('an editor can upload a photo or a PDF', async () => {
  await assertSucceeds(uploadBytes(ref(bucket(EDITOR), 'media/1_me.webp'), bytes(), { contentType: 'image/webp' }));
  await assertSucceeds(uploadBytes(ref(bucket(EDITOR), 'media/2_me.jpeg'), bytes(), { contentType: 'image/jpeg' }));
  await assertSucceeds(uploadBytes(ref(bucket(MANAGER), 'media/3_cv.pdf'), bytes(), { contentType: 'application/pdf' }));
});
test('uploads need an editing role', async () => {
  for (const uid of [undefined, STRANGER, VIEWER]) {
    await assertFails(uploadBytes(ref(bucket(uid), 'media/x.webp'), bytes(), { contentType: 'image/webp' }));
  }
});
test('only photos and PDFs under 20 MB, only in media/, and never over an old file', async () => {
  await assertFails(uploadBytes(ref(bucket(EDITOR), 'media/x.html'), bytes(), { contentType: 'text/html' }));
  await assertFails(uploadBytes(ref(bucket(EDITOR), 'media/x.svg'), bytes(), { contentType: 'image/svg+xml' }));
  await assertFails(uploadBytes(ref(bucket(EDITOR), 'media/big.jpeg'), bytes(21 * 1024 * 1024), { contentType: 'image/jpeg' }));
  await assertFails(uploadBytes(ref(bucket(EDITOR), 'other/x.webp'), bytes(), { contentType: 'image/webp' }));
  await assertFails(uploadBytes(ref(bucket(EDITOR), 'media/old.webp'), bytes(), { contentType: 'image/webp' }));
});
test('anyone can download site media; nothing else is readable by rules', async () => {
  await assertSucceeds(getBytes(ref(bucket(), 'media/old.webp')));
  await assertFails(getBytes(ref(bucket(), 'cv/old.pdf')));
});
