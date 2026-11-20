import zlib
import struct
import os
import math

def create_png(width, height, pixels):
    raw_data = bytearray()
    for row in pixels:
        raw_data.append(0)  # filter type 0
        for r, g, b, a in row:
            raw_data.extend([r, g, b, a])
    
    compressed = zlib.compress(bytes(raw_data), level=9)
    
    png = bytearray(b'\x89PNG\r\n\x1a\n')
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data)
    png.extend(struct.pack('>I', len(ihdr_data)))
    png.extend(b'IHDR')
    png.extend(ihdr_data)
    png.extend(struct.pack('>I', ihdr_crc))
    
    idat_crc = zlib.crc32(b'IDAT' + compressed)
    png.extend(struct.pack('>I', len(compressed)))
    png.extend(b'IDAT')
    png.extend(compressed)
    png.extend(struct.pack('>I', idat_crc))
    
    iend_crc = zlib.crc32(b'IEND')
    png.extend(struct.pack('>I', 0))
    png.extend(b'IEND')
    png.extend(struct.pack('>I', iend_crc))
    
    return bytes(png)

def generate_socioquest_icon(size):
    pixels = [[(18, 35, 62, 255) for _ in range(size)] for _ in range(size)] # #12233E
    
    cx, cy = size / 2, size / 2
    r_outer = size * 0.44
    r_inner = size * 0.40
    r_core = size * 0.16
    
    # Border & radial gradient
    for y in range(size):
        for x in range(size):
            dx, dy = x - cx, y - cy
            dist = math.sqrt(dx * dx + dy * dy)
            
            # Subtle dark vignette at edges
            if dist > r_outer + (size * 0.04):
                pixels[y][x] = (14, 8, 5, 255) # #0E0805
            elif dist > r_outer:
                # Outer gold ring
                t = (dist - r_outer) / (size * 0.04)
                r = int(244 * (1 - t) + 14 * t)
                g = int(179 * (1 - t) + 8 * t)
                b = int(35 * (1 - t) + 5 * t)
                pixels[y][x] = (r, g, b, 255)
            elif dist > r_inner:
                # Deep navy groove
                pixels[y][x] = (22, 43, 70, 255) # #162B46
            elif dist > r_inner - (size * 0.02):
                # Inner gold keyline
                pixels[y][x] = (232, 168, 56, 255) # #E8A838
            else:
                # Sunburst rays (8 primary rays)
                angle = math.atan2(dy, dx)
                ray_intensity = (math.cos(angle * 8) + 1) / 2 # 0 to 1
                
                if dist < r_core:
                    # Central gold medallion
                    pixels[y][x] = (244, 179, 35, 255) # #F4B323
                elif dist < r_inner * 0.85 and ray_intensity > 0.65:
                    # Sunburst ray tip
                    blend = (ray_intensity - 0.65) / 0.35
                    r = int(18 * (1 - blend) + 244 * blend)
                    g = int(35 * (1 - blend) + 179 * blend)
                    b = int(62 * (1 - blend) + 35 * blend)
                    pixels[y][x] = (r, g, b, 255)
                    
    # Draw central cross / star in core medallion
    core_star_r = size * 0.08
    for y in range(size):
        for x in range(size):
            dx, dy = x - cx, y - cy
            dist = math.sqrt(dx * dx + dy * dy)
            if dist < core_star_r:
                pixels[y][x] = (81, 54, 41, 255) # #513629
            if dist < core_star_r * 0.5:
                pixels[y][x] = (242, 233, 216, 255) # #F2E9D8
                
    return create_png(size, size, pixels)

os.makedirs('d:/SocioQuest/public', exist_ok=True)

png192 = generate_socioquest_icon(192)
with open('d:/SocioQuest/public/icon-192.png', 'wb') as f:
    f.write(png192)
print("Generated public/icon-192.png (192x192)")

png512 = generate_socioquest_icon(512)
with open('d:/SocioQuest/public/icon-512.png', 'wb') as f:
    f.write(png512)
print("Generated public/icon-512.png (512x512)")
