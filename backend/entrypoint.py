import subprocess
import sys
import time
import signal

def main():
    print("Starting Security Scanner Backend and Test Vulnerable API...", flush=True)

    # Start test vulnerable API (port 5001)
    vulnerable_proc = subprocess.Popen(
        [sys.executable, "test_api/vulnerable_app.py"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True
    )

    # Start backend scanner app (port 5000)
    backend_proc = subprocess.Popen(
        [sys.executable, "app.py"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True
    )

    # Set non-blocking read for outputs
    import os
    os.set_blocking(vulnerable_proc.stdout.fileno(), False)
    os.set_blocking(backend_proc.stdout.fileno(), False)

    def signal_handler(signum, frame):
        print(f"\nReceived signal {signum}. Terminating services...", flush=True)
        vulnerable_proc.terminate()
        backend_proc.terminate()
        sys.exit(0)

    signal.signal(signal.SIGTERM, signal_handler)
    signal.signal(signal.SIGINT, signal_handler)

    try:
        while True:
            # Check vulnerable API logs
            try:
                vuln_line = vulnerable_proc.stdout.read()
                if vuln_line:
                    for line in vuln_line.splitlines():
                        print(f"[TEST_API] {line}", flush=True)
            except Exception:
                pass

            # Check backend scanner logs
            try:
                backend_line = backend_proc.stdout.read()
                if backend_line:
                    for line in backend_line.splitlines():
                        print(f"[BACKEND]  {line}", flush=True)
            except Exception:
                pass

            # Check if processes are still running
            if vulnerable_proc.poll() is not None:
                print(f"Test API process stopped with exit code {vulnerable_proc.returncode}. Exiting container...", flush=True)
                break
            if backend_proc.poll() is not None:
                print(f"Backend process stopped with exit code {backend_proc.returncode}. Exiting container...", flush=True)
                break

            time.sleep(0.5)

    except KeyboardInterrupt:
        pass
    finally:
        vulnerable_proc.terminate()
        backend_proc.terminate()
        vulnerable_proc.wait()
        backend_proc.wait()

if __name__ == '__main__':
    main()
