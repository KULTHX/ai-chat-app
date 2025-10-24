import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { invokeLLM } from "./_core/llm";
import {
  createConversation,
  getConversations,
  getConversation,
  addMessage,
  getMessages,
  updateConversationTitle,
  deleteConversation,
} from "./db";

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  chat: router({
    createConversation: protectedProcedure
      .input(z.object({ title: z.string().min(1) }))
      .mutation(async ({ ctx, input }) => {
        const conversationId = await createConversation(ctx.user.id, input.title);
        return { id: conversationId, title: input.title };
      }),

    listConversations: protectedProcedure.query(async ({ ctx }) => {
      return await getConversations(ctx.user.id);
    }),

    getConversation: protectedProcedure
      .input(z.object({ conversationId: z.number() }))
      .query(async ({ ctx, input }) => {
        const conversation = await getConversation(input.conversationId, ctx.user.id);
        if (!conversation) {
          throw new Error("Conversation not found");
        }

        const messages = await getMessages(input.conversationId, ctx.user.id);
        return { conversation, messages };
      }),

    sendMessage: protectedProcedure
      .input(
        z.object({
          conversationId: z.number(),
          message: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const conversation = await getConversation(input.conversationId, ctx.user.id);
        if (!conversation) {
          throw new Error("Conversation not found");
        }

        await addMessage(input.conversationId, ctx.user.id, "user", input.message);

        const previousMessages = await getMessages(input.conversationId, ctx.user.id);

        const conversationHistory = previousMessages.map((msg) => ({
          role: msg.role === "user" ? ("user" as const) : ("assistant" as const),
          content: msg.content,
        }));

        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "أنت مساعد ذكي متعدد اللغات. تتحدث بلطف واحترافية. إذا لم تتمكن من الإجابة على سؤال، قل ذلك بصراحة.",
            },
            ...conversationHistory,
          ],
        });

        const content = response.choices?.[0]?.message?.content;
        const assistantMessage =
          typeof content === "string" ? content : "عذراً، حدث خطأ في الحصول على الرد.";

        await addMessage(input.conversationId, ctx.user.id, "assistant", assistantMessage);

        return {
          userMessage: input.message,
          assistantMessage,
        };
      }),

    updateTitle: protectedProcedure
      .input(
        z.object({
          conversationId: z.number(),
          title: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await updateConversationTitle(input.conversationId, ctx.user.id, input.title);
        return { success: true };
      }),

    deleteConversation: protectedProcedure
      .input(z.object({ conversationId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteConversation(input.conversationId, ctx.user.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;

