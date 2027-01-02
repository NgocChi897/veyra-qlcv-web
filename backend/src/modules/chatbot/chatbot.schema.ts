import { z } from 'zod';

export const askChatbotSchema = z.object({
  question: z
    .string({ required_error: 'Bạn vui lòng nhập câu hỏi để tôi có thể hỗ trợ nhé!' })
    .trim()
    .min(1, 'Bạn vui lòng nhập câu hỏi để tôi có thể hỗ trợ nhé!')
    .max(500, 'Nội dung câu hỏi quá dài. Vui lòng rút gọn câu hỏi dưới 500 ký tự.')
});

export type AskChatbotInput = z.infer<typeof askChatbotSchema>;
