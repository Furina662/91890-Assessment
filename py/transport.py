# import libraries
import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, HTTPServer
from calculate import calculate_results_for_all_subjects
from stats import build_project_statistics, build_batch_chart_statistics

class UeRankTransportHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        self.project_root = Path(__file__).resolve().parent.parent
        super().__init__(*args, directory=str(self.project_root), **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        if self.path == "/statistics":
            try:
                return self._send_json(200, build_project_statistics(self.project_root))
            except Exception as request_error:
                return self._send_json(400, {"error": str(request_error)})

        return super().do_GET()

    # send JSON response
    def _send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    # handle POST requests
    def do_POST(self):
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            body_bytes = self.rfile.read(content_length)
            json_data = json.loads(body_bytes.decode("utf-8"))

            if self.path != "/calculate-batch":
                return self._send_json(404, {"error": "Not Found"})

            subjects = json_data.get("subjects", [])
            batch_result = calculate_results_for_all_subjects(subjects)
            batch_result = build_batch_chart_statistics(batch_result)
            return self._send_json(200, batch_result)

        except Exception as request_error:
            return self._send_json(400, {"error": str(request_error)})

# run local server
def main():
    local_server_port = 9191
    try:
        ue_rank_server = HTTPServer(("localhost", local_server_port), UeRankTransportHandler)
        ue_rank_server.serve_forever()
    except OSError as startup_error:
        print(f"Failed to start server on localhost:{local_server_port}. {startup_error}")


if __name__ == "__main__":
    main()
