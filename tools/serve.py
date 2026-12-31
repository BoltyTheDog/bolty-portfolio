#!/usr/bin/env python3
"""The finished site on this computer only: python3 tools/serve.py  ->  http://127.0.0.1:4400"""
import http.server,os,re,sys
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dist'); PORT=int(sys.argv[1]) if len(sys.argv)>1 else 4400
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def __init__(self,*a,**k): super().__init__(*a,directory=DIST,**k)
    def log_message(self,*a): pass
    def end_headers(self): self.send_header('Cache-Control','no-cache'); super().end_headers()
    def do_GET(self):
        # videos and point clouds are asked for in pieces
        m=re.match(r'bytes=(\d+)-(\d*)$',self.headers.get('Range','')); f=self.translate_path(self.path)
        if not m or not os.path.isfile(f): return super().do_GET()
        n=os.path.getsize(f); a=int(m[1]); b=min(int(m[2] or n-1),n-1)
        if a>=n: return self.send_error(416)
        self.send_response(206); self.send_header('Content-Type',self.guess_type(f)); self.send_header('Accept-Ranges','bytes'); self.send_header('Content-Range',f'bytes {a}-{b}/{n}'); self.send_header('Content-Length',str(b-a+1)); self.end_headers()
        with open(f,'rb') as h: h.seek(a); self.wfile.write(h.read(b-a+1))
http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
