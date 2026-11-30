import requests
import json

api_key = "sk-76bb748e014840e0aa14368c7c61770e"  # Your API Key

url = "https://api.deepseek.com/chat/completions"
data = {
    "model": "deepseek-chat",
    "messages": [
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user", "content": "Hello!"}
    ],
    "stream": False
}
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}"
}

try:
    response = requests.post(url, headers=headers, data=json.dumps(data))

    # Check if the request was successful (status code 200)
    if response.status_code == 200:
        print(response.json())  # Print the JSON response
    else:
        print(f"Error: {response.status_code}, {response.text}")  # Print error details

except requests.exceptions.RequestException as e:
    print(f"An error occurred: {e}")
