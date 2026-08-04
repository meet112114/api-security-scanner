# Use a lightweight python image
FROM python:3.11-slim

# Set the working directory inside the container
WORKDIR /app

# Copy the requirements file first to take advantage of Docker caching
COPY requirements.txt .

# Install Python packages
RUN pip install --no-cache-dir -r requirements.txt

# Copy all files from backend folder into /app
COPY . .

# Expose ports: 5000 (Backend Scanner) and 5001 (Vulnerable Test API)
EXPOSE 5000
EXPOSE 5001

# Run the custom entrypoint orchestrator script
CMD ["python", "entrypoint.py"]
