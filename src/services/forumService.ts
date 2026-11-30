import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import {
  FORUM_BAN_REASON_MAX_LEN,
  sanitizeForumAuthorName,
  sanitizeForumMessageContent,
  validateForumMessageInput,
  type ForumBanRecord,
  type ForumMessage,
} from '../utils/profanityFilter';

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

export function generateForumMessageId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `msg_${Date.now()}_${rand}`;
}

export function subscribeForumMessages(
  onData: (messages: ForumMessage[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'forum_messages'),
    where('createdAt', '>', Timestamp.fromMillis(0)),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const messages: ForumMessage[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            messageId: String(d.messageId ?? docSnap.id),
            authorUid: String(d.authorUid ?? ''),
            authorName: String(d.authorName ?? 'Thành viên'),
            isOwner: Boolean(d.isOwner),
            content: String(d.content ?? ''),
            createdAtMs: timestampToMs(d.createdAt),
          };
        })
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(messages);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'forum_messages');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeUserForumBanStatus(
  uid: string,
  onData: (ban: ForumBanRecord | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `forum_bans/${uid}`;
  return onSnapshot(
    doc(db, 'forum_bans', uid),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      const d = docSnap.data();
      onData({
        uid: String(d.uid ?? uid),
        userName: String(d.userName ?? 'Thành viên'),
        reason: String(d.reason ?? ''),
        bannedByUid: String(d.bannedByUid ?? ''),
        createdAtMs: timestampToMs(d.createdAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAllForumBans(
  onData: (bans: ForumBanRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'forum_bans'),
    (snapshot) => {
      const bans: ForumBanRecord[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: String(d.uid ?? docSnap.id),
            userName: String(d.userName ?? 'Thành viên'),
            reason: String(d.reason ?? ''),
            bannedByUid: String(d.bannedByUid ?? ''),
            createdAtMs: timestampToMs(d.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(bans);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'forum_bans');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function sendForumMessage(params: {
  authorUid: string;
  authorName: string;
  isOwner: boolean;
  content: string;
}): Promise<ForumMessage> {
  const validationError = validateForumMessageInput(params.content);
  if (validationError) {
    throw new Error(validationError);
  }

  const messageId = generateForumMessageId();
  const safeAuthorName = sanitizeForumAuthorName(params.authorName);
  const safeContent = sanitizeForumMessageContent(params.content);
  const path = `forum_messages/${messageId}`;

  try {
    await setDoc(doc(db, 'forum_messages', messageId), {
      messageId,
      authorUid: params.authorUid,
      authorName: safeAuthorName,
      isOwner: Boolean(params.isOwner),
      content: safeContent,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    messageId,
    authorUid: params.authorUid,
    authorName: safeAuthorName,
    isOwner: Boolean(params.isOwner),
    content: safeContent,
    createdAtMs: Date.now(),
  };
}

export async function deleteForumMessage(messageId: string): Promise<void> {
  const path = `forum_messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'forum_messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function banUserFromForum(params: {
  targetUid: string;
  targetUserName: string;
  reason: string;
  bannedByUid: string;
}): Promise<void> {
  const path = `forum_bans/${params.targetUid}`;
  const safeName = sanitizeForumAuthorName(params.targetUserName);
  const safeReason = params.reason.trim().slice(0, FORUM_BAN_REASON_MAX_LEN);

  try {
    await setDoc(doc(db, 'forum_bans', params.targetUid), {
      uid: params.targetUid,
      userName: safeName,
      reason: safeReason,
      bannedByUid: params.bannedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function unbanUserFromForum(targetUid: string): Promise<void> {
  const path = `forum_bans/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'forum_bans', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
