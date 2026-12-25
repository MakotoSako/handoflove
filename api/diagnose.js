// api/diagnose.js
export default async function handler(req, res) {
  // POSTリクエスト以外は許可しない
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Vercelの環境変数からAPIキーを取得
  const apiKey = GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'サーバーに GEMINI_API_KEY が設定されていません。' });
  }

  try {
    const { image1, image2, prompt } = req.body;

    if (!image1 || !image2) {
      return res.status(400).json({ error: '2枚の手相画像が必要です。' });
    }

    // data:image/jpeg;base64,xxxx の形式からMIMEタイプとBase64本体を分離
    const parseDataUrl = (dataUrl) => {
      const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (!match) return { mimeType: 'image/jpeg', data: dataUrl };
      return { mimeType: match[1], data: match[2] };
    };

    const img1 = parseDataUrl(image1);
    const img2 = parseDataUrl(image2);

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const requestBody = {
      contents: [
        {
          parts: [
            {
              text:
                prompt ||
                'あなたは経験豊富な手相占い師です。添付された2枚の手相写真（1枚目と2枚目）を読み解き、二人の恋愛・性格・価値観の相性スコア（100点満点）と、具体的な相性診断結果、今後のアドバイスを温かくロマンチックなトーンで日本語で返してください。',
            },
            {
              inlineData: {
                mimeType: img1.mimeType,
                data: img1.data,
              },
            },
            {
              inlineData: {
                mimeType: img2.mimeType,
                data: img2.data,
              },
            },
          ],
        },
      ],
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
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
    return res.status(500).json({ error: 'サーバー内部エラーが発生しました。' });
  }
}