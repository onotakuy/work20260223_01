const http = require("http");
const fs = require("fs");
const path = require("path");
const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic();
const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf-8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }

  if (req.method === "POST" && req.url === "/api/detect") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", async () => {
      try {
        const { image, mediaType } = JSON.parse(body);

        const response = await client.messages.create({
          model: "claude-opus-4-6",
          max_tokens: 1024,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image",
                  source: {
                    type: "base64",
                    media_type: mediaType,
                    data: image,
                  },
                },
                {
                  type: "text",
                  text: `この画像に映っている車を分析してください。以下の情報をJSON形式で返してください。車が複数台ある場合はすべて含めてください。車が映っていない場合は "cars" を空配列にしてください。

{
  "cars": [
    {
      "maker": "メーカー名",
      "model": "車種名",
      "generation": "世代やモデルイヤー（わかる場合）",
      "confidence": "high / medium / low"
    }
  ],
  "note": "補足情報があれば"
}

JSON以外の文字列は出力しないでください。`,
                },
              ],
            },
          ],
        });

        const text = response.content[0].text;
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ result: text }));
      } catch (err) {
        console.error("API Error:", err.message);
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });

    return;
  }

  res.writeHead(404);
  res.end("Not Found");
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
