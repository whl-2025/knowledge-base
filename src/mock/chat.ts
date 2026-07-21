import type { ChatMessage, Conversation, CreateConversationResponse } from '@/types';
import { mockRequest } from '@/api/request';

const conversations: Conversation[] = [
  {
    id: 'conv_1',
    title: '年假制度咨询',
    created_at: '2026-07-05T10:00:00Z',
    updated_at: '2026-07-05T10:30:00Z',
  },
  {
    id: 'conv_2',
    title: '报销流程说明',
    created_at: '2026-07-04T14:00:00Z',
    updated_at: '2026-07-04T14:20:00Z',
  },
];

const messagesStore: Record<string, ChatMessage[]> = {
  conv_1: [
    {
      id: 'msg_1',
      role: 'user',
      content: '员工年假有多少天？',
      created_at: '2026-07-05T10:00:00Z',
    },
    {
      id: 'msg_2',
      role: 'assistant',
      content:
        '根据公司 **《员工休假管理制度》** 第三章规定：\n\n| 累计工作年限 | 年休假天数 |\n| --- | --- |\n| 满1年不满10年 | 5天 |\n| 满10年不满20年 | 10天 |\n| 满20年以上 | 15天 |\n\n> 年假需提前向直属主管申请，经审批后方可休假。',
      created_at: '2026-07-05T10:00:05Z',
    },
  ],
  conv_2: [
    {
      id: 'msg_3',
      role: 'user',
      content: '差旅费报销需要哪些材料？',
      created_at: '2026-07-04T14:00:00Z',
    },
    {
      id: 'msg_4',
      role: 'assistant',
      content:
        '差旅费报销需提供以下材料：\n\n1. 差旅费报销单\n2. 交通票据原件\n3. 住宿发票\n4. 出差审批单\n\n**注意：** 请在出差结束后 *15个工作日内* 提交报销申请。',
      created_at: '2026-07-04T14:00:08Z',
    },
  ],
};

let convCounter = 3;
let msgCounter = 5;

const policyAnswers: Record<string, string> = {
  年假: '根据 **《员工休假管理制度》**，员工年休假天数按累计工作年限确定：\n\n- 满1年不满10年：**5天**\n- 满10年不满20年：**10天**\n- 满20年以上：**15天**\n\n> 年假需提前申请并经主管审批。',
  报销: '差旅费报销需在出差结束后 **15个工作日内** 提交，材料包括：\n\n1. 报销单\n2. 交通票据\n3. 住宿发票\n4. 出差审批单\n\n具体标准参见《费用报销管理办法》。',
  考勤: '公司实行标准工时制，工作时间为 **周一至周五 9:00-18:00**。\n\n迟到早退按《考勤管理制度》相关规定处理，月度累计迟到 **3次以上** 将予以通报。',
  加班: '因工作需要加班须提前填写 **加班申请单** 并经部门负责人审批。\n\n| 类型 | 结算方式 |\n| --- | --- |\n| 工作日加班 | 1.5倍调休或加班费 |\n| 周末及法定节假日 | 2-3倍结算 |',
};

function generateAnswer(question: string): string {
  for (const [keyword, answer] of Object.entries(policyAnswers)) {
    if (question.includes(keyword)) return answer;
  }
  return `关于"${question}"的问题，我已检索相关制度文件。根据公司现行管理制度，建议您查阅对应制度原文或联系人力资源部门获取更详细的说明。如需了解具体条款，请提供更详细的问题描述。`;
}

export async function mockListConversations() {
  const sorted = [...conversations].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  );
  return mockRequest(sorted, 300);
}

export async function mockCreateConversation() {
  const now = new Date().toISOString();
  const conv: CreateConversationResponse = {
    id: `conv_${convCounter++}`,
    title: '新对话',
    created_at: now,
  };
  conversations.unshift({
    ...conv,
    updated_at: now,
  });
  messagesStore[conv.id] = [];
  return mockRequest(conv, 200);
}

export async function mockGetMessages(conversationId: string) {
  const messages = messagesStore[conversationId] ?? [];
  return mockRequest(messages, 200);
}

export async function mockStreamChat(
  conversationId: string,
  question: string,
  onChunk: (chunk: string) => void,
): Promise<void> {
  const now = new Date().toISOString();
  const userMsg: ChatMessage = {
    id: `msg_${msgCounter++}`,
    role: 'user',
    content: question,
    created_at: now,
  };

  if (!messagesStore[conversationId]) {
    messagesStore[conversationId] = [];
  }
  messagesStore[conversationId].push(userMsg);

  const conv = conversations.find((c) => c.id === conversationId);
  if (conv) {
    conv.updated_at = now;
    if (conv.title === '新对话') {
      conv.title = question.length > 20 ? `${question.slice(0, 20)}...` : question;
    }
  }

  const answer = generateAnswer(question);
  const chunkSize = 4;
  for (let i = 0; i < answer.length; i += chunkSize) {
    await new Promise((r) => setTimeout(r, 30));
    onChunk(answer.slice(i, i + chunkSize));
  }

  const assistantMsg: ChatMessage = {
    id: `msg_${msgCounter++}`,
    role: 'assistant',
    content: answer,
    created_at: new Date().toISOString(),
  };
  messagesStore[conversationId].push(assistantMsg);
}
