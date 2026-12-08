export interface SafeFetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
}

/**
 * Safe API Fetch Wrapper
 * Validates Content-Type, logs request/response details, catches HTML fallback responses,
 * and prevents JSON parsing errors when backend is offline or serving index.html.
 */
export async function safeApiFetch<T = any>(
  endpointUrl: string,
  options: SafeFetchOptions = {}
): Promise<T> {
  const method = options.method || 'GET';
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const body = options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined;

  // STEP 2: Verify and log request details
  console.log(`[API Request Pipeline] -> ${method} ${endpointUrl}`);
  console.log(`  Request URL:`, endpointUrl);
  console.log(`  Method:     `, method);
  console.log(`  Headers:    `, headers);
  console.log(`  Payload:    `, options.body);

  let response: Response;
  try {
    response = await fetch(endpointUrl, {
      method,
      headers,
      body,
    });
  } catch (networkErr: any) {
    console.error(`[API Network Error] Could not connect to endpoint ${endpointUrl}:`, networkErr);
    throw new Error("Backend reconstruction service is unavailable.");
  }

  const contentType = response.headers.get("content-type") || "";

  // STEP 3: Inspect response parameters
  console.log(`[API Response Pipeline] <- ${response.status} ${response.statusText}`);
  console.log(`  Response Status:      `, response.status);
  console.log(`  Response StatusText:  `, response.statusText);
  console.log(`  Content-Type:         `, contentType);

  // Read response as text first before attempting JSON parsing
  const responseText = await response.text();

  // Inspect if response begins with <!DOCTYPE html>
  const isHtml = responseText.trim().toLowerCase().startsWith("<!doctype html>") || responseText.trim().toLowerCase().startsWith("<html");

  if (isHtml) {
    console.error(`[API Error] Received HTML (index.html) instead of JSON for ${endpointUrl}:`);
    console.error(`[Raw Response Preview]:\n${responseText.substring(0, 300)}...`);
    console.error(
      `[API Diagnosis] HTML was returned because Express backend is unavailable/not proxying this path, or static platform (e.g. Netlify) routed unhandled endpoint to SPA fallback index.html.`
    );
    // STEP 6: Display meaningful high demand/unavailable error
    throw new Error("Gemini AI is temporarily experiencing high demand. Please try again later.");
  }

  // STEP 7: Never parse as JSON unless Content-Type contains application/json
  if (!contentType.toLowerCase().includes("application/json")) {
    console.error(`[API Error] Unexpected Content-Type '${contentType}' for ${endpointUrl}. Raw text:`, responseText);
    throw new Error("Gemini AI is temporarily experiencing high demand. Please try again later.");
  }

  let jsonResult: any;
  try {
    jsonResult = JSON.parse(responseText);
  } catch (parseError) {
    console.error(`[API Error] Failed to parse JSON for ${endpointUrl}. Response text was:`, responseText);
    throw new Error("Gemini AI is temporarily experiencing high demand. Please try again later.");
  }

  if (!response.ok) {
    const serverErr = jsonResult?.error || jsonResult?.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(serverErr);
  }

  return jsonResult as T;
}
