import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { escapeHtml, sendMail, siteUrl } from "@/lib/mail";

/**
 * Восстановление пароля: одноразовая ссылка в письме.
 * В БД хранится только sha256 токена, поэтому утечка базы не даёт готовых ссылок.
 */

export const RESET_TOKEN_TTL_MINUTES = 60;
/** Не чаще одного письма в минуту на аккаунт */
const RESEND_INTERVAL_MS = 60_000;

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Создаёт ссылку и отправляет письмо. Тихо ничего не делает, если письмо только что уходило. */
export async function sendPasswordResetEmail(user: { id: string; name: string; email: string }) {
  const recent = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id, usedAt: null, createdAt: { gt: new Date(Date.now() - RESEND_INTERVAL_MS) } },
    select: { id: true },
  });
  if (recent) return;

  const token = randomBytes(32).toString("base64url");
  // Старые ссылки перестают работать — действует только последняя
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashResetToken(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60_000),
      },
    }),
  ]);

  const url = `${siteUrl()}/reset-password?token=${token}`;
  const text = [
    `Вітаємо, ${user.name}!`,
    "",
    "Ми отримали запит на відновлення пароля до вашого акаунта TechStore.",
    `Щоб задати новий пароль, перейдіть за посиланням (діє ${RESET_TOKEN_TTL_MINUTES} хвилин):`,
    url,
    "",
    "Якщо ви не робили запит, просто проігноруйте цей лист — пароль не зміниться.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="uk"><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border-radius:16px;padding:28px">
      <p style="margin:0 0 4px;font-size:20px;font-weight:bold;color:#7c3aed">TechStore</p>
      <h1 style="margin:16px 0 8px;font-size:22px">Відновлення пароля</h1>
      <p style="margin:0 0 4px">Вітаємо, ${escapeHtml(user.name)}!</p>
      <p style="margin:0 0 20px">Ми отримали запит на відновлення пароля до вашого акаунта. Посилання діє ${RESET_TOKEN_TTL_MINUTES} хвилин.</p>
      <p style="margin:0 0 20px"><a href="${escapeHtml(url)}" style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px">Задати новий пароль</a></p>
      <p style="margin:0;font-size:13px;color:#71717a">Якщо ви не робили запит, просто проігноруйте цей лист — пароль не зміниться.</p>
    </div>
    <p style="text-align:center;color:#a1a1aa;font-size:12px;margin-top:16px">Цей лист надіслано автоматично, відповідати на нього не потрібно.</p>
  </div>
</body></html>`;

  await sendMail({ to: user.email, subject: "Відновлення пароля — TechStore", html, text });
}
