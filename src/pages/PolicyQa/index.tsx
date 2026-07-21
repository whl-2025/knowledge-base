import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Input, List, Spin, Typography, message } from 'antd';
import { PlusOutlined, MessageOutlined } from '@ant-design/icons';
import {
  createConversationApi,
  getMessagesApi,
  listConversationsApi,
  streamChat,
} from '@/api/chat';
import type { ChatMessage, Conversation } from '@/types';
import MarkdownContent from '@/components/MarkdownContent';
import './index.css';

const { Text } = Typography;
const { TextArea } = Input;

export default function PolicyQaPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const loadConversations = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await listConversationsApi();
      if (res.code === 0) {
        setConversations(res.data);
      }
    } catch {
      message.error('加载对话列表失败');
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: string) => {
    setLoadingMessages(true);
    try {
      const res = await getMessagesApi(conversationId);
      if (res.code === 0) {
        setMessages(res.data);
      }
    } catch {
      message.error('加载对话记录失败');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleNewConversation = async () => {
    try {
      const res = await createConversationApi();
      if (res.code !== 0) {
        message.error(res.message || '创建对话失败');
        return;
      }
      setConversations((prev) => [
        { ...res.data, updated_at: res.data.created_at },
        ...prev,
      ]);
      setActiveId(res.data.id);
      setMessages([]);
      setInput('');
    } catch {
      message.error('创建对话失败');
    }
  };

  const handleSelectConversation = (id: string) => {
    if (id === activeId) return;
    abortRef.current?.abort();
    setStreaming(false);
    setActiveId(id);
    loadMessages(id);
  };

  const handleSend = async () => {
    const question = input.trim();
    if (!question || streaming) return;

    let conversationId = activeId;

    if (!conversationId) {
      try {
        const res = await createConversationApi();
        if (res.code !== 0) {
          message.error(res.message || '创建对话失败');
          return;
        }
        conversationId = res.data.id;
        setConversations((prev) => [
          { ...res.data, updated_at: res.data.created_at },
          ...prev,
        ]);
        setActiveId(conversationId);
      } catch {
        message.error('创建对话失败');
        return;
      }
    }

    const userMsg: ChatMessage = {
      id: `temp_user_${Date.now()}`,
      role: 'user',
      content: question,
      created_at: new Date().toISOString(),
    };
    const assistantMsg: ChatMessage = {
      id: `temp_assistant_${Date.now()}`,
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChat(
        conversationId,
        question,
        (chunk) => {
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.role === 'assistant') {
              updated[updated.length - 1] = { ...last, content: last.content + chunk };
            }
            return updated;
          });
        },
        controller.signal,
      );
      loadConversations();
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        message.error('回答生成失败，请重试');
        setMessages((prev) => prev.slice(0, -1));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
      return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  };

  return (
    <div className="policy-qa-page">
      <aside className="policy-qa-sidebar">
        <Button
          type="primary"
          icon={<PlusOutlined />}
          block
          onClick={handleNewConversation}
          className="policy-qa-new-btn"
        >
          新建对话
        </Button>

        <div className="policy-qa-history">
          <Text type="secondary" className="policy-qa-history-title">
            对话记录
          </Text>
          <Spin spinning={loadingList}>
            <List
              dataSource={conversations}
              locale={{ emptyText: '暂无对话' }}
              renderItem={(item) => (
                <List.Item
                  className={`policy-qa-conv-item${activeId === item.id ? ' active' : ''}`}
                  onClick={() => handleSelectConversation(item.id)}
                >
                  <MessageOutlined className="policy-qa-conv-icon" />
                  <div className="policy-qa-conv-info">
                    <div className="policy-qa-conv-title">{item.title}</div>
                    <div className="policy-qa-conv-time">{formatTime(item.updated_at)}</div>
                  </div>
                </List.Item>
              )}
            />
          </Spin>
        </div>
      </aside>

      <main className="policy-qa-main">
        <div className="policy-qa-messages">
          {loadingMessages ? (
            <div className="policy-qa-loading">
              <Spin />
            </div>
          ) : messages.length === 0 ? (
            <div className="policy-qa-empty">
              <MessageOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />
              <Text type="secondary">请输入制度相关问题，我将为您检索并解答</Text>
            </div>
          ) : (
            messages.map((msg, index) => (
              <div
                key={msg.id}
                className={`policy-qa-message policy-qa-message--${msg.role}`}
              >
                <div className="policy-qa-message-content">
                  {msg.role === 'assistant' ? (
                    <>
                      {msg.content ? <MarkdownContent content={msg.content} /> : null}
                      {streaming && index === messages.length - 1 && (
                        <span className="policy-qa-cursor">▋</span>
                      )}
                    </>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="policy-qa-input-area">
          <TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入制度相关问题，Enter 发送，Shift+Enter 换行"
            autoSize={{ minRows: 1, maxRows: 4 }}
            disabled={streaming}
            className="policy-qa-input"
          />
          <Button
            type="primary"
            onClick={handleSend}
            loading={streaming}
            disabled={!input.trim()}
          >
            发送
          </Button>
        </div>
      </main>
    </div>
  );
}
