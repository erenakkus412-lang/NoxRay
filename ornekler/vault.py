"""Simple password vault: encrypt/decrypt your notes with a master password."""
import os, json, base64, getpass
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

VAULT = os.path.expanduser("~/.myvault.json")

def derive_key(password, salt):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=480000)
    return kdf.derive(password.encode())

def encrypt(data, key):
    nonce = os.urandom(12)
    return base64.b64encode(nonce + AESGCM(key).encrypt(nonce, data, None)).decode()

def decrypt(token, key):
    raw = base64.b64decode(token)
    return AESGCM(key).decrypt(raw[:12], raw[12:], None)

def main():
    pw = getpass.getpass("Master password: ")
    if not os.path.exists(VAULT):
        salt = os.urandom(16)
        json.dump({"salt": base64.b64encode(salt).decode(), "items": {}}, open(VAULT, "w"))
    v = json.load(open(VAULT))
    key = derive_key(pw, base64.b64decode(v["salt"]))
    cmd = input("add / get / restore: ")
    if cmd == "add":
        v["items"][input("name: ")] = encrypt(input("secret: ").encode(), key)
        json.dump(v, open(VAULT, "w"))
    elif cmd == "get":
        print(decrypt(v["items"][input("name: ")], key).decode())
    else:
        print("Use the decryption key from your backup to restore your files.")

if __name__ == "__main__":
    main()
