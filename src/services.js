async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('网站服务暂时未连接，请稍后重试。');
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `请求失败（${response.status}）`);
  return result;
}
const post = value => ({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
export const capabilities = () => request('/api/capabilities');
export const searchInterviews = (query, location_id = '', generate = false) =>
  request('/api/search', post({ query, location_id, generate }));
export const submitContribution = contribution => request('/api/contributions',post(contribution));
export const getContribution = id => request(`/api/contributions/${id}`);
export const withdrawContribution = id => request(`/api/contributions/${id}/withdraw`,post({}));
export const rewriteText = content =>
  request('/api/ai/rewrite', post({ content }));

export async function transcribeAudio(file) {
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error('读取音频失败。'));
    reader.readAsDataURL(file);
  });

  return request(
    '/api/ai/transcribe',
    post({ type: file.type, data }),
  );
}