"""
WOKE AI -- Python backend server
Serves the frontend, proxies Anthropic API, and fetches live market data.

To run:
  1. python server.py
  2. Open: http://localhost:8080
"""

from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
import urllib.request
import urllib.error
import ssl
import mimetypes

PORT = int(os.environ.get("PORT", 8080))
API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))

# SSL context for external API calls
CTX = ssl.create_default_context()


def fetch_url(url, headers=None):
    """Fetch a URL and return parsed JSON."""
    req = urllib.request.Request(url, headers=headers or {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    })
    with urllib.request.urlopen(req, context=CTX, timeout=10) as resp:
        return json.loads(resp.read())


def get_crypto_prices():
    """Fetch crypto prices from CoinGecko free API."""
    ids = "bitcoin,ethereum,solana,dogecoin,ripple,cardano"
    url = f"https://api.coingecko.com/api/v3/simple/price?ids={ids}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true"
    data = fetch_url(url)
    result = []
    name_map = {"bitcoin": "BTC", "ethereum": "ETH", "solana": "SOL", "dogecoin": "DOGE", "ripple": "XRP", "cardano": "ADA"}
    for coin_id, symbol in name_map.items():
        if coin_id in data:
            d = data[coin_id]
            result.append({
                "symbol": symbol,
                "price": d.get("usd", 0),
                "change24h": round(d.get("usd_24h_change", 0), 2),
                "marketCap": d.get("usd_market_cap", 0),
                "type": "crypto"
            })
    return result


def get_stock_prices():
    """Fetch stock/commodity/energy prices via Yahoo Finance."""
    symbols = {
        "SPY": ("S&P 500", "index"),
        "QQQ": ("NASDAQ", "index"),
        "DIA": ("DOW", "index"),
        "GC=F": ("GOLD", "commodity"),
        "SI=F": ("SILVER", "commodity"),
        "CL=F": ("OIL (WTI)", "energy"),
        "NG=F": ("NAT GAS", "energy"),
    }
    tickers = ",".join(symbols.keys())
    url = f"https://query1.finance.yahoo.com/v7/finance/quote?symbols={tickers}"
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
    data = fetch_url(url, headers)

    result = []
    quotes = data.get("quoteResponse", {}).get("result", [])
    for q in quotes:
        sym = q.get("symbol", "")
        if sym in symbols:
            name, asset_type = symbols[sym]
            price = q.get("regularMarketPrice", 0)
            change = q.get("regularMarketChangePercent", 0)
            result.append({
                "symbol": name,
                "price": round(price, 2),
                "change24h": round(change, 2),
                "type": asset_type
            })
    return result


class Handler(BaseHTTPRequestHandler):

    def send_json(self, code, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def serve_file(self, filepath):
        """Serve a static file from ROOT_DIR."""
        full = os.path.join(ROOT_DIR, filepath.lstrip("/"))
        if not os.path.isfile(full):
            self.send_error(404, "Not found")
            return
        ctype, _ = mimetypes.guess_type(full)
        with open(full, "rb") as f:
            content = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        path = self.path.split("?")[0]  # strip query params

        if path == "/" or path == "/index.html":
            # Vite-built landing page; fall back to the Oracle chat app
            # if the frontend hasn't been built yet.
            if os.path.isfile(os.path.join(ROOT_DIR, "dist", "index.html")):
                self.serve_file("dist/index.html")
            else:
                self.serve_file("oracle/index.html")
            return

        if path == "/oracle" or path == "/oracle/":
            self.serve_file("oracle/index.html")
            return

        if path == "/api/market":
            crypto = []
            stocks = []
            errors = []
            try:
                crypto = get_crypto_prices()
            except Exception as e:
                errors.append(f"crypto: {e}")
            try:
                stocks = get_stock_prices()
            except Exception as e:
                errors.append(f"stocks: {e}")
            self.send_json(200, {"assets": stocks + crypto, "errors": errors})
            return

        # Fallback: built assets first (e.g. /assets/*.js), then repo files
        if os.path.isfile(os.path.join(ROOT_DIR, "dist", path.lstrip("/"))):
            self.serve_file("dist/" + path.lstrip("/"))
            return
        self.serve_file(path)

    def do_POST(self):
        if self.path == "/api/chat":
            if not API_KEY:
                self.send_json(500, {"error": "ANTHROPIC_API_KEY not set."})
                return

            length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(length))

            payload = json.dumps({
                "model": body.get("model", "claude-sonnet-4-20250514"),
                "max_tokens": body.get("max_tokens", 1024),
                "system": body.get("system", ""),
                "messages": body.get("messages", []),
            }).encode("utf-8")

            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=payload,
                headers={
                    "Content-Type": "application/json",
                    "x-api-key": API_KEY,
                    "anthropic-version": "2023-06-01",
                },
                method="POST",
            )

            try:
                with urllib.request.urlopen(req, context=CTX) as resp:
                    data = resp.read()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(data)
            except urllib.error.HTTPError as e:
                error_body = e.read().decode()
                self.send_response(e.code)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(error_body.encode())
        else:
            self.send_error(404, "Not found")

    def log_message(self, format, *args):
        # Safely print without unicode issues on Windows
        try:
            print(f"  {args[0]}")
        except Exception:
            pass


if __name__ == "__main__":
    print()
    print(f"  WOKE AI server running at http://localhost:{PORT}")
    if API_KEY:
        print("  API key loaded")
    else:
        print("  WARNING: No API key set!")
    print()
    HTTPServer(("", PORT), Handler).serve_forever()
