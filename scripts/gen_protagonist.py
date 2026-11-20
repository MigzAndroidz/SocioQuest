import zlib
import struct
import os

def create_png(width, height, pixels):
    """
    pixels is a 2D array of (R, G, B, A) tuples of shape [height][width]
    """
    raw_data = bytearray()
    for row in pixels:
        raw_data.append(0) # filter type 0 (None)
        for r, g, b, a in row:
            raw_data.extend([r, g, b, a])
    
    compressed = zlib.compress(bytes(raw_data), level=9)
    
    png = bytearray(b'\x89PNG\r\n\x1a\n')
    
    # IHDR
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data)
    png.extend(struct.pack('>I', len(ihdr_data)))
    png.extend(b'IHDR')
    png.extend(ihdr_data)
    png.extend(struct.pack('>I', ihdr_crc))
    
    # IDAT
    idat_crc = zlib.crc32(b'IDAT' + compressed)
    png.extend(struct.pack('>I', len(compressed)))
    png.extend(b'IDAT')
    png.extend(compressed)
    png.extend(struct.pack('>I', idat_crc))
    
    # IEND
    iend_crc = zlib.crc32(b'IEND')
    png.extend(struct.pack('>I', 0))
    png.extend(b'IEND')
    png.extend(struct.pack('>I', iend_crc))
    
    return bytes(png)

# 48 wide x 96 high grid
W, H = 48, 96
grid = [[(0, 0, 0, 0) for _ in range(W)] for _ in range(H)]

def rect(x, y, w, h, col):
    for r in range(y, min(H, y + h)):
        for c in range(x, min(W, x + w)):
            grid[r][c] = col

def p(x, y, col):
    if 0 <= y < H and 0 <= x < W:
        grid[y][x] = col

# Palette
cOutline    = (14, 8, 5, 255)       # #0E0805
cHair       = (30, 20, 14, 255)     # dark colonial swept hair
cHairLight  = (50, 36, 26, 255)
cSkin       = (205, 150, 105, 255)  # warm Filipino complexion
cSkinShadow = (160, 110, 75, 255)
cShirt      = (242, 233, 216, 255)  # off-white tucked camisa
cShirtShadow= (210, 198, 178, 255)
cShirtLight = (255, 250, 240, 255)
cLeather    = (81, 54, 41, 255)     # #513629 leather satchel
cLeatherLight=(120, 80, 55, 255)
cGold       = (232, 168, 56, 255)   # #E8A838 brass buckle
cPants      = (32, 38, 50, 255)     # dark 19th-century trousers
cPantsShadow= (20, 24, 34, 255)
cShoes      = (45, 28, 20, 255)     # sturdy leather shoes

# --- Head & Hair ---
rect(17, 6, 14, 12, cHair)
rect(15, 8, 18, 10, cHair)
rect(18, 7, 12, 2, cHairLight)

# Face
rect(18, 12, 12, 10, cSkin)
rect(17, 14, 14, 7, cSkin)
p(20, 16, cOutline) # Left Eye
p(26, 16, cOutline) # Right Eye
p(17, 16, cSkinShadow) # ear
p(23, 17, cSkinShadow) # nose
rect(19, 21, 10, 1, cSkinShadow) # jaw

# Neck
rect(21, 22, 6, 5, cSkin)
rect(21, 25, 6, 2, cSkinShadow)

# --- Camisa de Chino (Shirt) ---
rect(15, 27, 18, 25, cShirt)
rect(14, 29, 20, 22, cShirt)
rect(15, 27, 1, 25, cShirtShadow)
rect(32, 29, 2, 22, cShirtShadow)
rect(23, 27, 2, 24, cShirtLight)
rect(18, 50, 12, 3, cShirtShadow)

# Collar & buttons
rect(20, 26, 8, 2, cShirtLight)
p(23, 28, cShirtShadow)
p(23, 33, cShirtShadow)

# Left Arm (viewer right)
rect(32, 30, 5, 18, cShirt)
rect(33, 46, 4, 4, cShirtLight)
rect(34, 50, 3, 5, cSkin)

# Right Arm (viewer left)
rect(11, 30, 5, 18, cShirt)
rect(11, 46, 4, 4, cShirtLight)
rect(12, 50, 3, 5, cSkin)

# --- Leather Satchel ---
for i in range(24):
    sx = int(28 - i * 0.65)
    sy = 27 + i
    p(sx, sy, cLeather)
    p(sx + 1, sy, cLeatherLight)
p(23, 37, cGold)
p(24, 37, cGold)

# Satchel Bag on Hip
rect(10, 48, 8, 12, cLeather)
rect(11, 49, 6, 10, cLeatherLight)
rect(10, 48, 8, 3, cLeather)
p(14, 53, cGold)

# --- Dark Trousers ---
rect(16, 52, 16, 3, cOutline) # belt
rect(16, 54, 16, 8, cPants)
rect(16, 62, 7, 22, cPants) # leg 1
rect(17, 62, 5, 21, cPantsShadow)
rect(25, 62, 7, 22, cPants) # leg 2
rect(26, 62, 5, 21, cPantsShadow)

# --- Sturdy Leather Shoes ---
rect(14, 84, 9, 6, cShoes)
rect(13, 87, 11, 3, cOutline)
rect(25, 84, 9, 6, cShoes)
rect(24, 87, 11, 3, cOutline)

# Outlines
rect(13, 28, 1, 24, cOutline)
rect(34, 30, 1, 21, cOutline)
rect(15, 54, 1, 32, cOutline)
rect(32, 54, 1, 32, cOutline)
rect(23, 63, 2, 20, cOutline)

# Scale up 2x (96x192) for high fidelity
SCALE = 2
scaled_W = W * SCALE
scaled_H = H * SCALE
scaled_grid = [[grid[r // SCALE][c // SCALE] for c in range(scaled_W)] for r in range(scaled_H)]

png_bytes = create_png(scaled_W, scaled_H, scaled_grid)

os.makedirs('d:/SocioQuest/src/assets/characters', exist_ok=True)
out_path = 'd:/SocioQuest/src/assets/characters/protagonist.png'
with open(out_path, 'wb') as f:
    f.write(png_bytes)

print(f"Generated {out_path} ({scaled_W}x{scaled_H}, {len(png_bytes)} bytes)")
