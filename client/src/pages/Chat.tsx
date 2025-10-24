import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Plus, Trash2 } from "lucide-react";

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

export default function Chat() {
  const { user } = useAuth();
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const conversationsQuery = trpc.chat.listConversations.useQuery();
  const createConversationMutation = trpc.chat.createConversation.useMutation();
  const sendMessageMutation = trpc.chat.sendMessage.useMutation();
  const getConversationQuery = trpc.chat.getConversation.useQuery(
    { conversationId: selectedConversationId || 0 },
    { enabled: selectedConversationId !== null }
  );
  const deleteConversationMutation = trpc.chat.deleteConversation.useMutation();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (getConversationQuery.data) {
      setMessages(
        getConversationQuery.data.messages.map((msg) => ({
          ...msg,
          createdAt: new Date(msg.createdAt),
        }))
      );
    }
  }, [getConversationQuery.data]);

  const handleCreateConversation = async () => {
    const title = prompt("أدخل اسم المحادثة:");
    if (!title) return;

    try {
      const result = await createConversationMutation.mutateAsync({ title });
      setSelectedConversationId(result.id);
      conversationsQuery.refetch();
    } catch (error) {
      console.error("خطأ في إنشاء محادثة:", error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !selectedConversationId || isLoading) return;

    const userMessage = inputValue;
    setInputValue("");
    setIsLoading(true);

    try {
      const result = await sendMessageMutation.mutateAsync({
        conversationId: selectedConversationId,
        message: userMessage,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: prev.length + 1,
          role: "user",
          content: userMessage,
          createdAt: new Date(),
        },
        {
          id: prev.length + 2,
          role: "assistant",
          content: result.assistantMessage,
          createdAt: new Date(),
        },
      ]);
    } catch (error) {
      console.error("خطأ في إرسال الرسالة:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteConversation = async (conversationId: number) => {
    if (!confirm("هل أنت متأكد من حذف هذه المحادثة؟")) return;

    try {
      await deleteConversationMutation.mutateAsync({ conversationId });
      if (selectedConversationId === conversationId) {
        setSelectedConversationId(null);
        setMessages([]);
      }
      conversationsQuery.refetch();
    } catch (error) {
      console.error("خطأ في حذف المحادثة:", error);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg text-gray-600">يرجى تسجيل الدخول أولاً</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* الشريط الجانبي */}
      <div className="w-64 bg-white border-l border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <Button onClick={handleCreateConversation} className="w-full gap-2">
            <Plus size={18} />
            محادثة جديدة
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversationsQuery.data?.map((conv) => (
            <div
              key={conv.id}
              className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition ${
                selectedConversationId === conv.id ? "bg-blue-50" : ""
              }`}
              onClick={() => setSelectedConversationId(conv.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{conv.title}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(conv.updatedAt).toLocaleDateString("ar-SA")}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteConversation(conv.id);
                  }}
                  className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* منطقة الدردشة */}
      <div className="flex-1 flex flex-col">
        {selectedConversationId ? (
          <>
            {/* رسائل الدردشة */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">ابدأ المحادثة بكتابة رسالة</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <Card
                      className={`max-w-md p-4 ${
                        msg.role === "user"
                          ? "bg-blue-500 text-white rounded-lg"
                          : "bg-white text-gray-900 rounded-lg border border-gray-200"
                      }`}
                    >
                      <p className="text-sm">{msg.content}</p>
                      <p
                        className={`text-xs mt-2 ${
                          msg.role === "user" ? "text-blue-100" : "text-gray-500"
                        }`}
                      >
                        {msg.createdAt.toLocaleTimeString("ar-SA")}
                      </p>
                    </Card>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* حقل الإدخال */}
            <div className="border-t border-gray-200 bg-white p-4">
              <form onSubmit={handleSendMessage} className="flex gap-3">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="اكتب رسالتك هنا..."
                  disabled={isLoading}
                  className="flex-1"
                />
                <Button type="submit" disabled={isLoading || !inputValue.trim()}>
                  {isLoading ? <Loader2 className="animate-spin" size={18} /> : "إرسال"}
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-lg text-gray-600 mb-4">لم تختر محادثة بعد</p>
              <Button onClick={handleCreateConversation} className="gap-2">
                <Plus size={18} />
                إنشاء محادثة جديدة
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

