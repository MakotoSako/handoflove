export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Vercelの環境変数 GEMINI_API_KEY が設定されていません。' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { image1, image2, prompt } = body;

    if (!image1 || !image2) {
      return res.status(400).json({ error: '2枚の手相画像が必要です。' });
    }

    const parseDataUrl = (dataUrl) => {
      const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (!match) return { mimeType: 'image/jpeg', data: dataUrl };
      return { mimeType: match[1], data: match[2] };
    };

    const img1 = parseDataUrl(image1);
    const img2 = parseDataUrl(image2);

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt || '2枚の手相写真から相性診断を日本語で行ってください。' },
              { inlineData: { mimeType: img1.mimeType, data: img1.data } },
              { inlineData: { mimeType: img2.mimeType, data: img2.data } },
            ],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'Gemini APIとの通信に失敗しました。',
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error('Diagnose API Error:', error);
    return res.status(500).json({ error: `サーバーエラー: ${error.message}` });
  }
};