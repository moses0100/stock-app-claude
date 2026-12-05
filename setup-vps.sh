#!/usr/bin/env bash
# =============================================================================
# setup-vps.sh — ตั้งค่าความปลอดภัยพื้นฐานสำหรับ VPS Ubuntu 24.04 ใหม่
#
# วิธีใช้ (รันในฐานะ root):
#   1. แก้ค่า SSH_PUBLIC_KEY ด้านล่างให้เป็น public key จริงของคุณ
#   2. sudo bash setup-vps.sh
#   3. ⚠️ ก่อนปิด session ปัจจุบัน ให้เปิด terminal ใหม่แล้วทดสอบ
#      ssh deploy@<IP> ให้เข้าได้ก่อน — ไม่งั้นอาจล็อกตัวเองออกจากเครื่อง
# =============================================================================

set -euo pipefail

# ----------------------------- ค่าที่ต้องแก้ -----------------------------
DEPLOY_USER="deploy"
# ใส่ public key จริง (เนื้อหาไฟล์ ~/.ssh/id_ed25519.pub บนเครื่องคุณ)
SSH_PUBLIC_KEY="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIH22Y1PZs1TMcgK8UGq5g6ufvjJ+ssovrRw/tgPRPqcF deploy@stock-app"
# -------------------------------------------------------------------------

# ฟังก์ชันช่วยแสดงสถานะ
log()  { echo -e "\n\033[1;36m==> $*\033[0m"; }
ok()   { echo -e "\033[1;32m    ✔ $*\033[0m"; }
warn() { echo -e "\033[1;33m    ⚠ $*\033[0m"; }
die()  { echo -e "\033[1;31m    ✘ $*\033[0m" >&2; exit 1; }

# ตรวจสอบเบื้องต้น: ต้องรันด้วย root
[[ $EUID -eq 0 ]] || die "ต้องรันสคริปต์นี้ด้วย root (sudo bash setup-vps.sh)"

# กันล็อกตัวเอง: ถ้ายังเป็น key placeholder จะไม่ยอมไปต่อ
# เพราะขั้นตอนที่ 6 จะปิด password login — ถ้า key ผิด จะ SSH เข้าไม่ได้อีกเลย
if [[ "$SSH_PUBLIC_KEY" == *"REPLACE_WITH_YOUR_PUBLIC_KEY"* ]]; then
  die "กรุณาแก้ SSH_PUBLIC_KEY ในสคริปต์ให้เป็น public key จริงก่อนรัน"
fi

log "เริ่มตั้งค่า VPS ($(lsb_release -ds 2>/dev/null || echo Ubuntu))"

# =============================================================================
# ขั้นที่ 1: สร้าง user deploy และเพิ่มเข้ากลุ่ม sudo
# =============================================================================
log "[1/7] สร้าง user '${DEPLOY_USER}' และเพิ่มเข้ากลุ่ม sudo"
if id "$DEPLOY_USER" &>/dev/null; then
  warn "user '${DEPLOY_USER}' มีอยู่แล้ว — ข้ามการสร้าง"
else
  # --disabled-password: ไม่ตั้งรหัสผ่าน (ล็อกอินด้วย SSH key เท่านั้น)
  adduser --disabled-password --gecos "" "$DEPLOY_USER"
  ok "สร้าง user '${DEPLOY_USER}' แล้ว"
fi
usermod -aG sudo "$DEPLOY_USER"
ok "เพิ่ม '${DEPLOY_USER}' เข้ากลุ่ม sudo แล้ว"

# =============================================================================
# ขั้นที่ 2: สร้างโฟลเดอร์ .ssh และวาง public key ลงใน authorized_keys
# =============================================================================
log "[2/7] ตั้งค่า SSH key ให้ '${DEPLOY_USER}'"
DEPLOY_HOME="$(getent passwd "$DEPLOY_USER" | cut -d: -f6)"
SSH_DIR="${DEPLOY_HOME}/.ssh"
AUTH_KEYS="${SSH_DIR}/authorized_keys"

mkdir -p "$SSH_DIR"
touch "$AUTH_KEYS"
# เพิ่ม key เฉพาะเมื่อยังไม่มี (รันซ้ำได้ไม่เกิด key ซ้ำ)
if grep -qxF "$SSH_PUBLIC_KEY" "$AUTH_KEYS"; then
  warn "key นี้มีอยู่ใน authorized_keys แล้ว — ข้าม"
else
  echo "$SSH_PUBLIC_KEY" >> "$AUTH_KEYS"
  ok "เพิ่ม public key ลง ${AUTH_KEYS} แล้ว"
fi

# =============================================================================
# ขั้นที่ 3: ตั้ง permission ให้ถูกต้อง (sshd จะไม่ยอมใช้ key ถ้า permission หลวม)
# =============================================================================
log "[3/7] ตั้ง permission ของ .ssh (700) และ authorized_keys (600)"
chmod 700 "$SSH_DIR"
chmod 600 "$AUTH_KEYS"
chown -R "${DEPLOY_USER}:${DEPLOY_USER}" "$SSH_DIR"
ok "permission: $(stat -c '%a %U' "$SSH_DIR") .ssh | $(stat -c '%a %U' "$AUTH_KEYS") authorized_keys"

# =============================================================================
# ขั้นที่ 4: ตั้งค่า Firewall (UFW) — เปิดเฉพาะ SSH, HTTP, HTTPS
# =============================================================================
log "[4/7] ตั้งค่า UFW firewall"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq ufw >/dev/null
ufw default deny incoming   # ปฏิเสธ traffic ขาเข้าทั้งหมดเป็นค่าเริ่มต้น
ufw default allow outgoing  # อนุญาต traffic ขาออก
ufw allow OpenSSH           # ต้องเปิด SSH ก่อน enable ไม่งั้นหลุดทันที
ufw allow 80/tcp            # HTTP
ufw allow 443/tcp           # HTTPS
ufw --force enable          # --force: ไม่ถามยืนยัน (y/n)
ok "UFW เปิดใช้งานแล้ว"
ufw status verbose

# =============================================================================
# ขั้นที่ 5: ติดตั้ง fail2ban และตั้งค่า jail [sshd]
# =============================================================================
log "[5/7] ติดตั้งและตั้งค่า fail2ban"
apt-get install -y -qq fail2ban >/dev/null
# เขียนลง jail.local (ไม่แก้ jail.conf ตรง ๆ เพราะจะถูกทับตอนอัปเดตแพ็กเกจ)
#   maxretry = ล็อกอินผิดได้ 5 ครั้ง
#   findtime = ภายในช่วง 600 วินาที (10 นาที)
#   bantime  = โดนแบน 3600 วินาที (1 ชั่วโมง)
#   backend  = systemd เพราะ Ubuntu 24.04 เก็บ log sshd ใน journald
cat > /etc/fail2ban/jail.local <<'EOF'
[sshd]
enabled  = true
port     = ssh
backend  = systemd
maxretry = 5
findtime = 600
bantime  = 3600
EOF
ok "เขียน /etc/fail2ban/jail.local แล้ว"

# =============================================================================
# ขั้นที่ 6: Hardening SSH — ปิด root login, ปิด password, เปิด pubkey
# =============================================================================
log "[6/7] แก้ไขการตั้งค่า SSH"
SSHD_CONFIG="/etc/ssh/sshd_config"
cp "$SSHD_CONFIG" "${SSHD_CONFIG}.bak.$(date +%Y%m%d%H%M%S)"
ok "สำรองไฟล์เดิมไว้ที่ ${SSHD_CONFIG}.bak.*"

# ฟังก์ชันตั้งค่า: ถ้ามีบรรทัดอยู่แล้ว (รวมที่ถูก comment) ให้แทนที่ ถ้าไม่มีให้เพิ่มท้ายไฟล์
set_sshd_option() {
  local key="$1" value="$2"
  if grep -qE "^[#[:space:]]*${key}[[:space:]]" "$SSHD_CONFIG"; then
    sed -i -E "s|^[#[:space:]]*${key}[[:space:]].*|${key} ${value}|" "$SSHD_CONFIG"
  else
    echo "${key} ${value}" >> "$SSHD_CONFIG"
  fi
  ok "${key} ${value}"
}
set_sshd_option PermitRootLogin        no
set_sshd_option PasswordAuthentication no
set_sshd_option PubkeyAuthentication   yes

# สำคัญ: sshd_config ของ Ubuntu มี "Include /etc/ssh/sshd_config.d/*.conf" อยู่บนสุด
# และ sshd ใช้ค่าที่เจอ "ครั้งแรก" — ไฟล์อย่าง 50-cloud-init.conf อาจตั้ง
# PasswordAuthentication yes ทับไว้ จึงเขียน drop-in ชื่อ 00-* ให้ถูกอ่านก่อนเสมอ
cat > /etc/ssh/sshd_config.d/00-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
EOF
ok "เขียน /etc/ssh/sshd_config.d/00-hardening.conf แล้ว"

# ตรวจ syntax ก่อน restart — ถ้า config พัง sshd จะไม่ขึ้นและเราจะเข้าเครื่องไม่ได้
sshd -t || die "sshd config มีข้อผิดพลาด — ยังไม่ restart (ดูไฟล์ .bak เพื่อกู้คืน)"
ok "sshd -t ผ่าน"

# =============================================================================
# ขั้นที่ 7: restart sshd และ enable fail2ban
# =============================================================================
log "[7/7] restart SSH และเปิดใช้งาน fail2ban"
# Ubuntu 24.04 ใช้ service ชื่อ "ssh" (ไม่ใช่ "sshd")
systemctl restart ssh
ok "restart ssh แล้ว"

systemctl enable --now fail2ban
systemctl restart fail2ban
sleep 2
fail2ban-client status sshd || warn "fail2ban ยังไม่พร้อม ลองเช็ค: systemctl status fail2ban"
ok "fail2ban ทำงานแล้ว"

# =============================================================================
# สรุปผล
# =============================================================================
log "เสร็จเรียบร้อย 🎉"
echo "  ค่าที่มีผลจริงของ sshd:"
sshd -T | grep -Ei '^(permitrootlogin|passwordauthentication|pubkeyauthentication) ' | sed 's/^/    /'
cat <<EOF

  ⚠️  สิ่งที่ต้องทำต่อ:
    1. อย่าเพิ่งปิด session นี้! เปิด terminal ใหม่แล้วทดสอบ:
         ssh ${DEPLOY_USER}@<IP ของ VPS>
    2. user '${DEPLOY_USER}' ยังไม่มีรหัสผ่าน จึงยังใช้ sudo ไม่ได้ ให้ตั้งด้วย:
         passwd ${DEPLOY_USER}
       (รหัสนี้ใช้กับ sudo เท่านั้น — SSH ยังต้องใช้ key)
EOF
