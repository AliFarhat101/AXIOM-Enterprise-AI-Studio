/**
 * E2E test: full knowledge-assistant user journey
 *
 * Flow: register → log in → upload document → ask question → assert answer
 *
 * By default, POST /api/documents and POST /api/agents/knowledge/invoke are
 * intercepted at the network layer so this test runs fast, free, and
 * deterministically without hitting the Gemini API.
 *
 * To run against the real Gemini API (e.g. pre-demo smoke test):
 *   RUN_LIVE_E2E=true npx playwright test
 */
import { test, expect } from '@playwright/test'

// ── Constants ──────────────────────────────────────────────────────────────

const MOCK_ANSWER =
  'Based on your document, retrieval-augmented generation (RAG) combines ' +
  'document retrieval with language models to produce grounded, accurate answers.'

const MOCK_DOC: Record<string, unknown> = {
  id: 9999,
  filename: 'test-knowledge.txt',
  uploaded_at: new Date().toISOString(),
}

const SAMPLE_CONTENT = Buffer.from(
  'Retrieval-Augmented Generation (RAG) is a technique that enhances language ' +
  'models by grounding their responses in retrieved document passages. ' +
  'The system converts queries to embeddings and uses cosine similarity to ' +
  'find the most relevant chunks from the knowledge base.'
)

// ── Test ───────────────────────────────────────────────────────────────────

test('knowledge assistant answers a question about an uploaded document', async ({ page }) => {
  const isLive = process.env.RUN_LIVE_E2E === 'true'

  // ── Network mocks (skipped when RUN_LIVE_E2E=true) ────────────────────
  if (!isLive) {
    // Mock document upload so we don't need a real Gemini embedding call
    await page.route('**/api/documents', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_DOC),
        })
      } else {
        await route.continue()
      }
    })

    // Mock agent invoke so we don't need a real Gemini LLM call
    await page.route('**/api/agents/knowledge/invoke', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 1,
          role: 'assistant',
          content: MOCK_ANSWER,
          structured_output: null,
          created_at: new Date().toISOString(),
        }),
      })
    })
  }

  // Use a timestamp-based email so repeated runs never collide.
  // Must use a real-looking TLD — Pydantic's EmailStr rejects .local.
  const email = `e2e.${Date.now()}@axiom-test.com`
  const password = 'E2eTestPass123!'
  const displayName = 'E2E Tester'

  // ── 1. Register ───────────────────────────────────────────────────────
  await page.goto('/login')

  // Switch to register mode
  await page.click('text=Sign up')

  // Fill registration form (display name field appears in register mode)
  await page.locator('input[type="text"]').fill(displayName)
  await page.locator('input[type="email"]').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.locator('button[type="submit"]').click()

  // Should redirect to dashboard after successful register + auto-login.
  // waitForURL with ** prefix matches both http://localhost:5000/ and with trailing slashes.
  await page.waitForURL('**/', { timeout: 15_000 })
  await expect(page.locator('h1')).toBeVisible({ timeout: 5_000 })

  // ── 2. Upload a document ──────────────────────────────────────────────
  await page.goto('/documents')

  // Set the file directly on the (hidden) file input
  await page.locator('input[type="file"]').setInputFiles({
    name: 'test-knowledge.txt',
    mimeType: 'text/plain',
    buffer: SAMPLE_CONTENT,
  })

  // Wait for the upload spinner to disappear (or mock to resolve)
  await page.waitForTimeout(1_500)

  // ── 3. Navigate to agents → Knowledge Assistant ───────────────────────
  await page.goto('/agents')

  // Click the Knowledge Assistant in the agent list
  await page.click('text=Knowledge Assistant')

  // ── 4. Ask a question ────────────────────────────────────────────────
  const question = 'What is retrieval-augmented generation?'
  const textarea = page.locator('textarea').first()
  await textarea.fill(question)
  await textarea.press('Enter')

  // ── 5. Assert the answer appears in the chat UI ───────────────────────
  // Match the first ~50 chars of the mocked answer text
  const snippet = MOCK_ANSWER.slice(0, 50)
  await expect(page.locator(`text=${snippet}`)).toBeVisible({ timeout: 15_000 })
})
