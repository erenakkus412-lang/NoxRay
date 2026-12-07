import ctypes
user32 = ctypes.windll.user32
VK_SPACE = 0x20
def jump_pressed():
    return user32.GetAsyncKeyState(VK_SPACE) & 0x8000
