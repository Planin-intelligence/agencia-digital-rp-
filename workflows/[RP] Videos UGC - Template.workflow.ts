import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Videos UGC - Template
// Nodes   : 29  |  Connections: 24
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// WorkflowConfiguration              set
// ParseScriptResponse                code
// SubmitToSora2Api                   httpRequest
// ExtractVideoJobId                  code
// Wait15Seconds                      wait
// CheckVideoStatus                   httpRequest
// ParseStatusResponse                code
// CheckIfComplete                    if
// DownloadVideoFile                  httpRequest
// SendVideoToTelegram                telegram                   [creds]
// SendErrorMessage                   telegram                   [creds]
// AnalyzeProductImageVisionApi       httpRequest
// GetPhotoFileFromTelegram           telegram                   [creds]
// ExtractPhotoAndText                set
// GenerateUgcScriptOpenai            httpRequest
// BuildPublicImageUrl                httpRequest
// Merge                              merge
// Step5Publishing                    stickyNote
// SendATextMessage                   telegram                   [creds]
// GenerateCaptionWithGpt4            httpRequest
// Step1TelegramSetup                 stickyNote
// Step2Configuration                 stickyNote
// Step3AiAnalysis                    stickyNote
// Step4VideoGeneration               stickyNote
// WorkflowOverview                   stickyNote
// PollTelegramEvery5s                scheduleTrigger
// GetTelegramUpdates                 httpRequest
// ExtractMessagesWithPhoto           code
// MarkUpdatesAsRead                  httpRequest
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// PollTelegramEvery5s
//    → GetTelegramUpdates
//      → ExtractMessagesWithPhoto
//        → MarkUpdatesAsRead
//        → WorkflowConfiguration
//          → ExtractPhotoAndText
//            → GetPhotoFileFromTelegram
//              → AnalyzeProductImageVisionApi
//                → GenerateUgcScriptOpenai
//                  → ParseScriptResponse
//                    → Merge.in(1)
//                      → SubmitToSora2Api
//                        → ExtractVideoJobId
//                          → Wait15Seconds
//                            → CheckVideoStatus
//                              → ParseStatusResponse
//                                → CheckIfComplete
//                                  → DownloadVideoFile
//                                    → SendVideoToTelegram
//                                      → GenerateCaptionWithGpt4
//                                        → SendATextMessage
//                                 .out(1) → Wait15Seconds (↩ loop)
//                                 .out(1) → SendErrorMessage
//              → BuildPublicImageUrl
//                → Merge (↩ loop)
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'RmPUAt6SH8RV3oCF',
    name: '[RP] Videos UGC - Template',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1', binaryMode: 'separate' },
})
export class RpVideosUgcTemplateWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'd118bd83-021e-470c-b6e2-f45fdced945b',
        name: 'Workflow Configuration',
        type: 'n8n-nodes-base.set',
        version: 3.4,
        position: [560, 1184],
    })
    WorkflowConfiguration = {
        assignments: {
            assignments: [
                {
                    id: 'id-4',
                    name: 'maxPollingAttempts',
                    type: 'number',
                    value: 20,
                },
                {
                    id: 'id-5',
                    name: 'muapiKey',
                    value: '219d2fa25e0621d8a215c2bd4d9047f43da8d260ab7ffae618fb3dffdb135308',
                    type: 'string',
                },
                {
                    id: '8b717e51-3c27-4787-b358-019f1438ea6c',
                    name: 'Model',
                    type: 'string',
                    value: 'sora-2',
                },
                {
                    id: 'c48eceea-cfec-4a6f-a379-127a3af40ad2',
                    name: 'aspect_ratio',
                    type: 'string',
                    value: '9:16',
                },
                {
                    id: '385e9561-7491-4df9-8f92-10b1a70180a8',
                    name: 'duration',
                    type: 'string',
                    value: '12',
                },
            ],
        },
        includeOtherFields: true,
        options: {},
    };

    @node({
        id: 'f6b90f3d-c3a2-4ac4-94ec-dbcad40cc333',
        name: 'Parse Script Response',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [1808, 1184],
    })
    ParseScriptResponse = {
        jsCode: `
// Parse the OpenRouter/OpenAI response from the HTTP Request node
const httpResponse = $input.item.json;

let scriptText = '';

// Handle OpenRouter/OpenAI response format
if (httpResponse.choices && httpResponse.choices[0]) {
  scriptText = httpResponse.choices[0].message.content;
} else if (httpResponse.content) {
  scriptText = httpResponse.content;
} else {
  scriptText = JSON.stringify(httpResponse);
}

// Clean up the script text (remove markdown code blocks if present)
scriptText = scriptText.replace(/\`\`\`json\\n?/g, '').replace(/\`\`\`\\n?/g, '').trim();

let scriptData;
try {
  scriptData = JSON.parse(scriptText);
} catch(e) {
  // If not valid JSON, wrap it
  scriptData = { 
    sora_prompt: scriptText,
    caption: scriptText,
    hashtags: [],
    hook: scriptText,
    frames: []
  };
}

return {
  json: {
    scriptData: scriptData,
    soraPrompt: scriptData.sora_prompt || scriptData.hook || scriptText,
    caption: scriptData.caption || scriptText,
    hashtags: scriptData.hashtags || [],
    rawScript: scriptText
  }
};
`,
    };

    @node({
        id: '5ab4832e-f0f0-48c6-961e-066ef12b23a9',
        name: 'Submit to Sora 2 API',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [240, 1488],
    })
    SubmitToSora2Api = {
        method: 'POST',
        url: 'https://api.muapi.ai/api/v1/openai-sora-2-image-to-video',
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'x-api-key',
                    value: "={{ $('Workflow Configuration').item.json.muapiKey }}",
                },
                {
                    name: 'Content-Type',
                    value: 'application/json',
                },
            ],
        },
        sendBody: true,
        contentType: 'json',
        body: {
            mode: 'json',
            jsonOutput: `={
  "prompt": {{ JSON.stringify($('Parse Script Response').item.json.videoPrompt) }},
  "images_list": [{{ JSON.stringify($('Build Public Image URL').item.json.publicImageUrl) }}],
  "aspect_ratio": "9:16",
  "duration": 10,
  "remove_watermark": true
}`,
        },
        options: {},
    };

    @node({
        id: '14948abc-ed10-44d4-92c8-02ccc2c6c207',
        name: 'Extract Video Job ID',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [464, 1488],
    })
    ExtractVideoJobId = {
        jsCode: `// Muapi retorna { request_id, status }
const response = $input.first().json;

if (!response.request_id) {
  throw new Error('Muapi nÃ£o retornou request_id: ' + JSON.stringify(response));
}

return [{
  json: {
    jobId: response.request_id,
    status: response.status || 'processing',
    provider: 'muapi'
  }
}];`,
    };

    @node({
        id: '1522a6fd-be95-4fe2-910f-57e60e19ac64',
        webhookId: '541fabb9-5832-4085-a6a1-67cb764cd9ca',
        name: 'Wait 15 Seconds',
        type: 'n8n-nodes-base.wait',
        version: 1.1,
        position: [688, 1488],
    })
    Wait15Seconds = {
        amount: 1,
    };

    @node({
        id: '4f83db5c-7a5a-4fc9-9a5a-a1239caa6c57',
        name: 'Check Video Status',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [912, 1488],
    })
    CheckVideoStatus = {
        method: 'GET',
        url: "=https://api.muapi.ai/api/v1/predictions/{{ $('Extract Video Job ID').item.json.jobId }}/result",
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'x-api-key',
                    value: "={{ $('Workflow Configuration').item.json.muapiKey }}",
                },
            ],
        },
        options: {},
    };

    @node({
        id: 'ad3a9068-d0f2-4982-8093-bf8d4c332409',
        name: 'Parse Status Response',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [1136, 1488],
    })
    ParseStatusResponse = {
        jsCode: `// Muapi retorna { id, status, outputs: ["url"] }
const response = $input.first().json;
const status = response.status || 'processing';

let videoUrl = null;
let isComplete = false;
let isFailed = false;

if (status === 'completed' || status === 'succeeded' || status === 'success') {
  isComplete = true;
  // Extrair URL do vÃ­deo do campo outputs
  const outputs = response.outputs || response.output || [];
  if (Array.isArray(outputs) && outputs.length > 0) {
    videoUrl = outputs[0];
  } else if (typeof outputs === 'string') {
    videoUrl = outputs;
  }
} else if (status === 'failed' || status === 'error') {
  isFailed = true;
}

return [{
  json: {
    status: status,
    isComplete: isComplete,
    isFailed: isFailed,
    videoUrl: videoUrl,
    jobId: response.id || response.request_id,
    rawResponse: response
  }
}];`,
    };

    @node({
        id: 'd684fc56-82ab-4c97-b53f-4068526a9f6d',
        name: 'Check If Complete',
        type: 'n8n-nodes-base.if',
        version: 2.2,
        position: [1808, 1488],
    })
    CheckIfComplete = {
        conditions: {
            options: {
                caseSensitive: true,
                leftValue: '',
                typeValidation: 'strict',
                version: 2,
            },
            combinator: 'or',
            conditions: [
                {
                    id: 'id-1',
                    operator: {
                        type: 'string',
                        operation: 'equals',
                    },
                    leftValue: "={{ $('Parse Status Response').item.json.status }}",
                    rightValue: 'COMPLETED',
                },
                {
                    id: 'id-2',
                    operator: {
                        type: 'string',
                        operation: 'equals',
                    },
                    leftValue: "={{ $('Parse Status Response').item.json.status }}",
                    rightValue: 'succeeded',
                },
                {
                    id: 'id-3',
                    operator: {
                        type: 'number',
                        operation: 'gte',
                    },
                    leftValue: "={{ $('Parse Status Response').item.json.pollingAttempt }}",
                    rightValue: "={{ $('Workflow Configuration').first().json.maxPollingAttempts }}",
                },
            ],
        },
        options: {},
    };

    @node({
        id: '631abf93-a412-4769-9161-941e666fb3bb',
        name: 'Download Video File',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [2256, 1472],
    })
    DownloadVideoFile = {
        url: '=https://queue.fal.run/fal-ai/sora-2/requests/{{ $json.requestId }}',
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'Authorization',
                    value: "={{ 'Key ' + $('Workflow Configuration').first().json.falApiKey }}",
                },
                {
                    name: 'Content-Type',
                    value: 'application/json',
                },
            ],
        },
        options: {},
    };

    @node({
        id: '9c4e387d-d47b-44b2-9fd4-2b08cf029a43',
        webhookId: 'd9da2536-a395-44dd-b680-5de6163e36cb',
        name: 'Send Video to Telegram',
        type: 'n8n-nodes-base.telegram',
        version: 1.2,
        position: [768, 1936],
        credentials: { telegramApi: { id: '68zvIUNQSsu4ZRHM', name: 'Vmktplace Bot' } },
    })
    SendVideoToTelegram = {
        operation: 'sendVideo',
        chatId: "={{ $('Telegram Trigger').first().json.message.chat.id }}",
        file: '={{ $json.video.url }}',
        additionalFields: {
            caption: '=Your UGC video is ready! ðŸŽ¥  {{ $json.video.url }}',
        },
    };

    @node({
        id: '2dad18e3-3b7a-47f6-b948-4c327fa60c1d',
        webhookId: '4df1ee60-06c0-4389-afb0-f6002132b0aa',
        name: 'Send Error Message',
        type: 'n8n-nodes-base.telegram',
        version: 1.2,
        position: [2048, 1504],
        credentials: { telegramApi: { id: '68zvIUNQSsu4ZRHM', name: 'Vmktplace Bot' } },
    })
    SendErrorMessage = {
        chatId: "={{ $('Telegram Trigger').item.json.message.chat.id }}",
        text: 'Video generation timed out or failed. Please try again with a different product image or description.',
        additionalFields: {},
    };

    @node({
        id: 'dcfa0e97-1b56-48a4-aacc-bf0f7dfb1257',
        name: 'Analyze Product Image (Vision API)',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [1232, 1184],
    })
    AnalyzeProductImageVisionApi = {
        method: 'POST',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'Authorization',
                    value: 'Bearer YOUR_OPENROUTER_API_KEY',
                },
                {
                    name: 'Content-Type',
                    value: 'application/json',
                },
                {
                    name: 'HTTP-Referer',
                    value: 'https://n8n.io',
                },
            ],
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: `={
  "model": "openai/gpt-4o",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Analyze this product image for a UGC marketing video. Identify: 1) Product name and category, 2) Key features and benefits, 3) Target audience, 4) Visual style and mood, 5) Key selling points. Be concise and specific."
        },
        {
          "type": "image_url",
          "image_url": {
            "url": "={{ $json.publicImageUrl }}"
          }
        }
      ]
    }
  ],
  "max_tokens": 1000
}`,
        options: {},
    };

    @node({
        id: '918f735a-2b6a-4515-8c6f-61778196300f',
        webhookId: '8f993dc8-22f5-4b69-99e4-b16c0f6487ab',
        name: 'Get Photo File from Telegram',
        type: 'n8n-nodes-base.telegram',
        version: 1.2,
        position: [1008, 1184],
        credentials: { telegramApi: { id: '68zvIUNQSsu4ZRHM', name: 'Vmktplace Bot' } },
    })
    GetPhotoFileFromTelegram = {
        resource: 'file',
        fileId: '={{ $json.photoUrl }}',
        additionalFields: {},
    };

    @node({
        id: '9cae8d6a-31a4-462d-8482-93ac5b591125',
        name: 'Extract Photo and text',
        type: 'n8n-nodes-base.set',
        version: 3.4,
        position: [784, 1184],
    })
    ExtractPhotoAndText = {
        assignments: {
            assignments: [
                {
                    id: 'id-1',
                    name: 'photoUrl',
                    type: 'string',
                    value: "={{ $json.message.photo ? $json.message.photo[$json.message.photo.length - 1].file_id : '' }}",
                },
                {
                    id: 'id-2',
                    name: 'promotionText',
                    type: 'string',
                    value: '={{ $json.message.caption || $json.message.text }}',
                },
            ],
        },
        includeOtherFields: true,
        options: {},
    };

    @node({
        id: 'ea8c58ec-28d1-47ac-b891-5f520a197d47',
        name: 'Generate UGC Script (OpenAI)',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [1456, 1184],
    })
    GenerateUgcScriptOpenai = {
        method: 'POST',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'Authorization',
                    value: 'Bearer YOUR_OPENROUTER_API_KEY',
                },
                {
                    name: 'Content-Type',
                    value: 'application/json',
                },
                {
                    name: 'HTTP-Referer',
                    value: 'https://n8n.io',
                },
            ],
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: `={
  "model": "openai/gpt-4o",
  "messages": [
    {
      "role": "system",
      "content": "You are an expert UGC (User-Generated Content) video script writer for eCommerce. Create engaging, authentic-sounding 12-second video scripts that convert viewers into buyers. Always respond with valid JSON only."
    },
    {
      "role": "user",
      "content": "Based on this product analysis: {{ $json.choices[0].message.content }}\\n\\nProduct caption/description: {{ $('Extract Photo and text').item.json.caption }}\\n\\nCreate a 12-second UGC video script in JSON format with this exact structure:\\n{\\n  \\"hook\\": \\"Opening line (0-2s)\\",\\n  \\"frames\\": [\\n    {\\"time\\": \\"0-3s\\", \\"action\\": \\"...\\", \\"dialogue\\": \\"...\\"},\\n    {\\"time\\": \\"3-6s\\", \\"action\\": \\"...\\", \\"dialogue\\": \\"...\\"},\\n    {\\"time\\": \\"6-9s\\", \\"action\\": \\"...\\", \\"dialogue\\": \\"...\\"},\\n    {\\"time\\": \\"9-12s\\", \\"action\\": \\"...\\", \\"dialogue\\": \\"...\\"}\\n  ],\\n  \\"sora_prompt\\": \\"Detailed video generation prompt for Sora 2\\",\\n  \\"hashtags\\": [\\"#tag1\\", \\"#tag2\\", \\"#tag3\\", \\"#tag4\\", \\"#tag5\\"],\\n  \\"caption\\": \\"Social media caption for the video\\"\\n}"
    }
  ],
  "response_format": {"type": "json_object"},
  "max_tokens": 1500
}`,
        options: {},
    };

    @node({
        id: 'cf8da3a8-e430-42b9-bcbe-d771ff736a85',
        name: 'Build Public Image URL',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [1232, 1024],
    })
    BuildPublicImageUrl = {
        method: 'POST',
        url: 'https://tmpfiles.org/api/v1/upload',
        sendBody: true,
        contentType: 'multipart-form-data',
        bodyParameters: {
            parameters: [
                {
                    parameterType: 'formBinaryData',
                    name: 'file',
                    inputDataFieldName: 'data',
                },
            ],
        },
        options: {
            response: {
                response: {
                    responseFormat: 'json',
                },
            },
        },
    };

    @node({
        id: 'e8db0d52-21e4-47a1-bf83-2b90fadeeddd',
        name: 'Merge',
        type: 'n8n-nodes-base.merge',
        version: 3.2,
        position: [2240, 1168],
    })
    Merge = {};

    @node({
        id: '34552393-86ff-4988-b40a-dae3c0d0d34b',
        name: 'Step 5 - Publishing',
        type: 'n8n-nodes-base.stickyNote',
        version: 1,
        position: [160, 1744],
    })
    Step5Publishing = {
        content: `# ðŸ“¤ STEP 5: PUBLISHING & TRACKING

### Install the Blotato [Blotato](https://blotato.com/?ref=firas) Node in n8n (Community Nodes)
1. In n8n, open **Settings â†’ Community Nodes**.  
2. Click **Install**, then add: \`@blotato/n8n-nodes-blotato\`.  
3. Log in to **Blotato**.  
4. Go to **Settings â†’ API Keys**.  
5. In n8n â†’ **Credentials â†’ New**.  
6. Choose **Blotato API** 
(provided by the community node you installed).  

2. TikTok Publishing (Blotato):
   â€¢ Pre-configured to auto-publish
   â€¢ Uses caption from GPT-4
   â€¢ Privacy: Public
   â€¢ Requires Blotato API key from Step 2`,
        height: 404,
        width: 2220,
        color: 5,
    };

    @node({
        id: '4ae0f34b-7d81-426c-9b8f-4a01ad24409a',
        webhookId: 'fe254b6f-f102-4441-96a6-d80efe3c766d',
        name: 'Send a text message',
        type: 'n8n-nodes-base.telegram',
        version: 1.2,
        position: [2240, 1856],
        credentials: { telegramApi: { id: '68zvIUNQSsu4ZRHM', name: 'Vmktplace Bot' } },
    })
    SendATextMessage = {
        chatId: "={{ $('Telegram Trigger').first().json.message.chat.id }}",
        text: 'Published',
        additionalFields: {},
    };

    @node({
        id: '41eb8c26-670d-4940-9bc9-ba90613e74c2',
        name: 'Generate Caption with GPT-4',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [992, 1936],
    })
    GenerateCaptionWithGpt4 = {
        method: 'POST',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'Authorization',
                    value: 'Bearer YOUR_OPENROUTER_API_KEY',
                },
                {
                    name: 'Content-Type',
                    value: 'application/json',
                },
                {
                    name: 'HTTP-Referer',
                    value: 'https://n8n.io',
                },
            ],
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: `={
  "model": "openai/gpt-4o",
  "messages": [
    {
      "role": "system",
      "content": "You are a social media expert specializing in viral eCommerce content. Create engaging captions with relevant hashtags."
    },
    {
      "role": "user",
      "content": "Create an engaging social media caption for this UGC video. Script info: {{ $('Parse Script Response').item.json.scriptData.caption }}. Include 5-10 relevant hashtags. Keep it under 150 characters plus hashtags."
    }
  ],
  "max_tokens": 500
}`,
        options: {},
    };

    @node({
        id: 'ac940182-725e-4875-be7a-45f874be7f7b',
        name: 'Step 1 - Telegram Setup',
        type: 'n8n-nodes-base.stickyNote',
        version: 1,
        position: [656, 192],
    })
    Step1TelegramSetup = {
        content: `# ðŸ“± STEP 1: TELEGRAM BOT SETUP

## ðŸ“„ **Documentation**: [Notion Guide](https://automatisation.notion.site/Generate-UGC-Promo-Videos-with-Blotato-and-Sora-2-for-eCommerce-2a23d6550fd980898426fe195192da6d?source=copy_link)

## Create Your Telegram Bot:
1. Open Telegram and search for @BotFather
2. Send /newbot command
3. Choose a name for your bot (e.g., "UGC Video Generator")
4. Choose a username (must end with 'bot', e.g., "myugc_video_bot")
5. Copy the API token provided

## Configure Telegram Trigger Node:
1. Click on "Telegram Trigger" node
2. Create new credential
3. Paste your bot token
4. Save credential

## Configure Telegram Nodes:
The following nodes need the same credential:
â€¢ Get Photo File from Telegram
â€¢ Send Video to Telegram
â€¢ Send Error Message

## Test Your Bot:
1. Activate this workflow
2. Find your bot in Telegram
3. Send /start to begin
4. Send a product image with caption`,
        height: 820,
        width: 420,
        color: 3,
    };

    @node({
        id: '41d17c01-3d6b-4390-a3e0-ddbe5e1e011c',
        name: 'Step 2 - Configuration',
        type: 'n8n-nodes-base.stickyNote',
        version: 1,
        position: [1088, 192],
    })
    Step2Configuration = {
        content: `# âš™ï¸ STEP 2: API KEYS CONFIGURATION

## Workflow Configuration Node:
This node stores all API keys and settings.

### 1. FAL.ai API Key:
â€¢ Go to https://fal.ai/
â€¢ Sign up / Log in
â€¢ Navigate to Dashboard â†’ API Keys
â€¢ Create new API key
â€¢ Copy and paste in 'falApiKey' field

### 2. OpenAI API Key:
â€¢ Already configured with n8n free credits
â€¢ Or use your own: https://platform.openai.com/api-keys

### 3. Video Settings (Pre-configured):
â€¢ maxPollingAttempts: 20 (max wait cycles)
â€¢ Model: sora-2
â€¢ aspect_ratio: 9:16 (vertical video)
â€¢ duration: 12 (seconds)

ðŸ’¡ You can adjust these values based on your needs:
- Change duration: 5, 10, or 12 seconds
- Change aspect_ratio: 16:9, 9:16, or 1:1`,
        height: 820,
        width: 420,
        color: 6,
    };

    @node({
        id: '334f22f1-d976-4c69-9d08-803a94e395eb',
        name: 'Step 3 - AI Analysis',
        type: 'n8n-nodes-base.stickyNote',
        version: 1,
        position: [1520, 192],
    })
    Step3AiAnalysis = {
        content: `# ðŸ¤– STEP 3: AI ANALYSIS & SCRIPT GENERATION

## How It Works:

### Extract Photo and Text:
â€¢ Extracts the highest quality photo from Telegram
â€¢ Captures your promotion text/caption

### Get Photo File from Telegram:
â€¢ Downloads the actual image file
â€¢ Prepares it for AI analysis

### Build Public Image URL:
â€¢ Uploads image to tmpfiles.org
â€¢ Creates publicly accessible URL
â€¢ Required for Sora 2 API

### Analyze Product Image (Vision API):
â€¢ Uses GPT-4o-mini with vision
â€¢ Analyzes: product features, target audience, visual style
â€¢ Extracts key selling points

### Generate UGC Script (OpenAI):
â€¢ Creates 12-second video script
â€¢ Frame-by-frame breakdown
â€¢ Natural dialogue and camera movements
â€¢ Generates trending hashtags
â€¢ Output: JSON format with frames array

âœ… No configuration needed - already set up!`,
        height: 820,
        width: 420,
        color: 5,
    };

    @node({
        id: '76c4ca21-2f00-4ecc-ac7b-1fbb05f2b8df',
        name: 'Step 4 - Video Generation',
        type: 'n8n-nodes-base.stickyNote',
        version: 1,
        position: [1952, 192],
    })
    Step4VideoGeneration = {
        content: `# ðŸŽ¥ STEP 4: VIDEO GENERATION WITH SORA 2

## Process Flow:

### 1. Submit to Sora 2 API:
â€¢ Sends image URL + script to FAL.ai
â€¢ Uses Sora 2 image-to-video model
â€¢ Returns job request_id

### 2. Polling Loop (Wait â†’ Check â†’ Parse):
â€¢ Waits 15 seconds between checks
â€¢ Checks video generation status
â€¢ Continues until complete or timeout
â€¢ Max attempts: 20 (configurable)

### 3. Check If Complete:
Routes based on status:
â€¢ âœ… COMPLETED/succeeded â†’ Download video
â€¢ â³ IN_PROGRESS â†’ Continue polling
â€¢ âŒ Timeout â†’ Send error message

### 4. Download Video File:
â€¢ Retrieves final video from FAL.ai
â€¢ Prepares for Telegram delivery

### 5. Send Video to Telegram:
â€¢ Delivers video to your chat
â€¢ Includes video URL in caption`,
        height: 820,
        width: 420,
        color: 7,
    };

    @node({
        id: '3cab5acb-c563-4dd6-bea5-8e379eb184d3',
        name: 'Workflow Overview',
        type: 'n8n-nodes-base.stickyNote',
        version: 1,
        position: [160, 192],
    })
    WorkflowOverview = {
        content: `# ðŸŽ¬ AUTOMATED UGC VIDEO GENERATOR

### ðŸŽ¥ Watch This Tutorial

@[youtube](SZMWXW8Vk8E)

## ðŸ“‹ What This Workflow Does:
Transforms product images into professional UGC marketing videos automatically:

1ï¸âƒ£ Receives product image + description via Telegram
2ï¸âƒ£ AI analyzes product features and target audience
3ï¸âƒ£ Generates engaging 12-second video script
4ï¸âƒ£ Creates video using Sora 2 AI (image-to-video)
5ï¸âƒ£ Delivers final video back to Telegram

## ðŸ“¬ Need Help or Want to Customize This?
**Contact me for consulting and support:** [LinkedIn](https://www.linkedin.com/in/dr-firas/) / [YouTube](https://www.youtube.com/@DRFIRASS)  / [ðŸš€ Mes Ateliers n8n  ](https://hotm.art/formation-n8n)`,
        height: 816,
        width: 480,
        color: 4,
    };

    @node({
        id: 'polling-schedule-001',
        name: 'Poll Telegram (Every 5s)',
        type: 'n8n-nodes-base.scheduleTrigger',
        version: 1.2,
        position: [40, 1184],
    })
    PollTelegramEvery5s = {
        rule: {
            interval: [
                {
                    field: 'seconds',
                    secondsInterval: 5,
                },
            ],
        },
    };

    @node({
        id: 'telegram-get-updates-001',
        name: 'Get Telegram Updates',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [280, 1184],
    })
    GetTelegramUpdates = {
        method: 'GET',
        url: 'https://api.telegram.org/bot7872433269:AAGuIf8nWnQrNWb7dgOwffVsAEPLJvmm0wA/getUpdates',
        sendQuery: true,
        queryParameters: {
            parameters: [
                {
                    name: 'timeout',
                    value: '0',
                },
                {
                    name: 'allowed_updates',
                    value: '["message"]',
                },
            ],
        },
        options: {},
    };

    @node({
        id: 'extract-messages-001',
        name: 'Extract Messages with Photo',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [520, 1184],
    })
    ExtractMessagesWithPhoto = {
        jsCode: `
// Pega o resultado da API do Telegram
const response = $input.first().json;

if (!response.ok || !response.result || response.result.length === 0) {
  // Sem novas mensagens - retorna array vazio para parar o fluxo
  return [];
}

// Filtra apenas mensagens com foto
const photoMessages = response.result.filter(update => 
  update.message && update.message.photo && update.message.photo.length > 0
);

if (photoMessages.length === 0) {
  return [];
}

// Formata cada mensagem como um item do n8n compatÃ­vel com o formato do Telegram Trigger
return photoMessages.map(update => ({
  json: {
    update_id: update.update_id,
    message: update.message,
    // Campos que o workflow original espera do Telegram Trigger
    message_id: update.message.message_id,
    from: update.message.from,
    chat: update.message.chat,
    date: update.message.date,
    photo: update.message.photo,
    caption: update.message.caption || ''
  }
}));
`,
    };

    @node({
        id: 'mark-read-001',
        name: 'Mark Updates as Read',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [760, 1084],
    })
    MarkUpdatesAsRead = {
        method: 'GET',
        url: 'https://api.telegram.org/bot7872433269:AAGuIf8nWnQrNWb7dgOwffVsAEPLJvmm0wA/getUpdates',
        sendQuery: true,
        queryParameters: {
            parameters: [
                {
                    name: 'offset',
                    value: '={{ $json.update_id + 1 }}',
                },
                {
                    name: 'limit',
                    value: '1',
                },
                {
                    name: 'timeout',
                    value: '0',
                },
            ],
        },
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Merge.out(0).to(this.SubmitToSora2Api.in(0));
        this.Wait15Seconds.out(0).to(this.CheckVideoStatus.in(0));
        this.CheckIfComplete.out(0).to(this.DownloadVideoFile.in(0));
        this.CheckIfComplete.out(1).to(this.Wait15Seconds.in(0));
        this.CheckIfComplete.out(1).to(this.SendErrorMessage.in(0));
        this.CheckVideoStatus.out(0).to(this.ParseStatusResponse.in(0));
        this.DownloadVideoFile.out(0).to(this.SendVideoToTelegram.in(0));
        this.ExtractVideoJobId.out(0).to(this.Wait15Seconds.in(0));
        this.SubmitToSora2Api.out(0).to(this.ExtractVideoJobId.in(0));
        this.ParseScriptResponse.out(0).to(this.Merge.in(1));
        this.ParseStatusResponse.out(0).to(this.CheckIfComplete.in(0));
        this.BuildPublicImageUrl.out(0).to(this.Merge.in(0));
        this.ExtractPhotoAndText.out(0).to(this.GetPhotoFileFromTelegram.in(0));
        this.SendVideoToTelegram.out(0).to(this.GenerateCaptionWithGpt4.in(0));
        this.GenerateCaptionWithGpt4.out(0).to(this.SendATextMessage.in(0));
        this.WorkflowConfiguration.out(0).to(this.ExtractPhotoAndText.in(0));
        this.GenerateUgcScriptOpenai.out(0).to(this.ParseScriptResponse.in(0));
        this.GetPhotoFileFromTelegram.out(0).to(this.AnalyzeProductImageVisionApi.in(0));
        this.GetPhotoFileFromTelegram.out(0).to(this.BuildPublicImageUrl.in(0));
        this.AnalyzeProductImageVisionApi.out(0).to(this.GenerateUgcScriptOpenai.in(0));
        this.PollTelegramEvery5s.out(0).to(this.GetTelegramUpdates.in(0));
        this.GetTelegramUpdates.out(0).to(this.ExtractMessagesWithPhoto.in(0));
        this.ExtractMessagesWithPhoto.out(0).to(this.MarkUpdatesAsRead.in(0));
        this.ExtractMessagesWithPhoto.out(0).to(this.WorkflowConfiguration.in(0));
    }
}
