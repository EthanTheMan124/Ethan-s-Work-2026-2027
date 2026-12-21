# Class Storage — How to Connect

Your own private folder on the class server. Only you can see what's in it.
Classroom network only — it won't work from home.

## 1. Change your temp password first

Go to **http://<NAS_IP>/changepw.py**

Enter your username, the temp password Ethan gave you, and a new password
only you know. Do this before putting anything in your folder.

## 2. Connect from Windows

1. Open **File Explorer**.
2. Click in the address bar at the top, type this, and press Enter:

```
\\<NAS_IP>\storage
```

3. Log in with your username and your **new** password.
   - If Windows asks for a domain or says the username is wrong, try
     `<NAS_IP>\yourusername` instead.
4. Your private folder is right there — drag files in and out like a
   normal folder.

**Optional — make it a drive letter:** right-click **This PC** →
**Map network drive** → pick a letter (like `S:`) → folder
`\\<NAS_IP>\storage` → check **Connect using different credentials**
and enter your username/password.

## Rules of the road

- **Don't keep your only copy here.** This is a RAID 0 stripe across two
  old surveillance drives (60,000+ hours each) — if either drive dies,
  everything on it is gone. Great for big files, game installs, and
  moving stuff around; not a backup.
- There's no per-person size limit yet, so don't fill the whole 3.6 TB —
  leave room for the other two people.
- Forgot your password or it won't connect? Ask Ethan.
