#import libraries
import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, HTTPServer
from calculate import calculate_result

class UeRankTransportHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        project_root = Path(__file__).resolve().parent.parent
        super().__init__(*args, directory=str(project_root), **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    #reponse to POST request
    def _send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    #post request
    def do_POST(self):
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            body_bytes = self.rfile.read(content_length)
            json_data = json.loads(body_bytes.decode("utf-8"))
            selected_subject_name = json_data.get("subjectName", "")
            selected_subject_grade_data = json_data.get("gradeData", [])
            
            #get result from calculate.py
            rank_result = calculate_result(
                selected_subject_name,
                selected_subject_grade_data,
            )
            #return success response
            return self._send_json(200, rank_result)
        
        #return error response if any error occurs
        except Exception as request_error:
            return self._send_json(400, {"error": str(request_error)})

#run local server to support calculate request
def main():
    local_server_port = 9191
    try:
        ue_rank_server = HTTPServer(("localhost", local_server_port), UeRankTransportHandler)
        ue_rank_server.serve_forever()
    except OSError as startup_error:
        print(f"Failed to start server on localhost:{local_server_port}. {startup_error}")


if __name__ == "__main__":
    main()
