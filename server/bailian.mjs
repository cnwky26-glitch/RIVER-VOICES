import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const env = loadEnv('development', root, 'DASHSCOPE_');

export const modelCapabilities = {
  generation: Boolean(
    env.DASHSCOPE_API_KEY &&
    env.DASHSCOPE_BASE_URL &&
    env.DASHSCOPE_MODEL
  ),
  transcription: Boolean(
    env.DASHSCOPE_API_KEY &&
    env.DASHSCOPE_BASE_URL &&
    env.DASHSCOPE_ASR_MODEL
  ),
};

const fail = (message, status) =>
  Object.assign(new Error(message), { status });

async function callModel(url, payload) {
  let response;

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.DASHSCOPE_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(60000),
    });
  } catch (error) {
    throw fail('百炼连接失败：' + error.message, 502);
  }

  const data = await response.json();

  if (!response.ok) {
    const code = data.code || data.error?.code || '模型请求失败';
    throw fail('百炼 HTTP ' + response.status + '：' + code, 502);
  }

  return data;
}

export async function generateText(system, content) {
  if (!modelCapabilities.generation) {
    throw fail('文字模型配置不完整。', 503);
  }

  const data = await callModel(
    env.DASHSCOPE_BASE_URL.replace(/\/$/, '') + '/chat/completions',
    {
      model: env.DASHSCOPE_MODEL,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content },
      ],
      max_tokens: 2000,
    },
  );

  return data.choices[0].message.content;
}

export async function transcribeAudio({ type, data }) {
  if (!modelCapabilities.transcription) {
    throw fail('语音模型配置不完整。', 503);
  }

  const formats = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
  };

  const mime = typeof type === 'string' ? type.split(';')[0] : '';

  if (
    !formats[mime] ||
    typeof data !== 'string' ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(data)
  ) {
    throw fail('请上传支持的音频文件。', 400);
  }

  if (Buffer.byteLength(data, 'base64') > 8 * 1024 * 1024) {
    throw fail('音频不能超过8MB。', 400);
  }

  const url = new URL(
    '/api/v1/services/aigc/multimodal-generation/generation',
    env.DASHSCOPE_BASE_URL,
  );

  const result = await callModel(url, {
    model: env.DASHSCOPE_ASR_MODEL,
    input: {
      messages: [{
        role: 'user',
        content: [{
          type: 'input_audio',
          input_audio: {
            data: 'data:' + mime + ';base64,' + data,
          },
        }],
      }],
    },
    parameters: {
      format: formats[mime],
      keep_dialect: true,
    },
  });

  return result.output.text;
}