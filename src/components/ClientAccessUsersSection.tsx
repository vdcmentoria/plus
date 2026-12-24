import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { SelectionUserPublic } from './ClientSelectionTab';

interface ClientAccessUsersSectionProps {
  collection: any;
  ownerId?: string;
  ownerEmail?: string;
  onUsersCountChange?: (count: number, requireLogin: boolean) => void;
}

export const ClientAccessUsersSection: React.FC<ClientAccessUsersSectionProps> = ({
  collection,
  ownerId,
  ownerEmail,
  onUsersCountChange,
}) => {
  const [selectionUsers, setSelectionUsers] = useState<SelectionUserPublic[]>(() =>
    Array.isArray(collection?.selectionUsers)
      ? collection.selectionUsers.map((u: any) => ({
          id: String(u.id),
          name: String(u.name || u.login),
          login: String(u.login),
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
        }))
      : []
  );

  const [requireSelectionUser, setRequireSelectionUser] = useState<boolean>(() => {
    if (typeof collection?.requireSelectionUser === 'boolean') return collection.requireSelectionUser;
    return Array.isArray(collection?.selectionUsers) && collection.selectionUsers.length > 0;
  });

  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState<SelectionUserPublic | null>(null);
  const [userNameInput, setUserNameInput] = useState('');
  const [userLoginInput, setUserLoginInput] = useState('');
  const [userPassInput, setUserPassInput] = useState('');
  const [showUserPass, setShowUserPass] = useState(false);
  const [savingUser, setSavingUser] = useState(false);
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showMsg = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 3200);
  };

  const authHeaders = useMemo<Record<string, string>>(() => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (ownerId) h['x-user-id'] = String(ownerId);
    if (ownerEmail) h['x-user-email'] = String(ownerEmail);
    return h;
  }, [ownerId, ownerEmail]);

  const refreshFromServer = useCallback(async () => {
    if (!collection?.id) return;
    try {
      const resp = await fetch(
        `/api/collections/${encodeURIComponent(String(collection.id))}/favorites`,
        { headers: authHeaders }
      );
      if (!resp.ok) return;
      const data = await resp.json();
      if (Array.isArray(data?.users)) {
        setSelectionUsers(data.users);
        if (typeof data?.requireSelectionUser === 'boolean') {
          setRequireSelectionUser(data.requireSelectionUser);
          onUsersCountChange?.(data.users.length, data.requireSelectionUser);
        }
      }
    } catch {}
  }, [collection?.id, authHeaders, onUsersCountChange]);

  useEffect(() => {
    refreshFromServer();
  }, [refreshFromServer]);

  useEffect(() => {
    onUsersCountChange?.(selectionUsers.length, requireSelectionUser);
  }, [selectionUsers.length, requireSelectionUser, onUsersCountChange]);

  const handleToggleRequireUser = async () => {
    const nextVal = !requireSelectionUser;
    if (nextVal && selectionUsers.length === 0) {
      setShowUserForm(true);
      setEditingUser(null);
      setUserFormError('Crie pelo menos um usuário abaixo para ativar a exigência de login.');
      return;
    }
    setRequireSelectionUser(nextVal);
    try {
      const resp = await fetch(
        `/api/collections/${encodeURIComponent(String(collection.id))}/selection-settings`,
        {
          method: 'PATCH',
          headers: authHeaders,
          body: JSON.stringify({ requireSelectionUser: nextVal }),
        }
      );
      if (resp.ok) {
        showMsg(nextVal ? 'Login obrigatório ativado para favoritos e álbum.' : 'Login obrigatório desativado.');
      } else {
        setRequireSelectionUser(!nextVal);
        showMsg('Erro ao atualizar configuração.');
      }
    } catch {
      setRequireSelectionUser(!nextVal);
      showMsg('Erro de conexão ao salvar.');
    }
  };

  const openCreateUserForm = () => {
    setEditingUser(null);
    setUserNameInput('');
    setUserLoginInput('');
    setUserPassInput('');
    setShowUserPass(false);
    setUserFormError(null);
    setShowUserForm(true);
  };

  const openEditUserForm = (user: SelectionUserPublic) => {
    setEditingUser(user);
    setUserNameInput(user.name);
    setUserLoginInput(user.login);
    setUserPassInput('');
    setShowUserPass(false);
    setUserFormError(null);
    setShowUserForm(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);
    const name = userNameInput.trim();
    const login = userLoginInput.trim();
    const password = userPassInput;

    if (!login) {
      setUserFormError('Informe o e-mail ou login do cliente.');
      return;
    }
    if (!editingUser && password.length < 3) {
      setUserFormError('A senha deve ter pelo menos 3 caracteres.');
      return;
    }
    if (editingUser && password.length > 0 && password.length < 3) {
      setUserFormError('A nova senha deve ter pelo menos 3 caracteres.');
      return;
    }

    setSavingUser(true);
    try {
      const url = editingUser
        ? `/api/collections/${encodeURIComponent(String(collection.id))}/selection-users/${encodeURIComponent(editingUser.id)}`
        : `/api/collections/${encodeURIComponent(String(collection.id))}/selection-users`;
      const method = editingUser ? 'PUT' : 'POST';
      const payload: any = { name: name || login, login };
      if (password.length >= 3) payload.password = password;

      const resp = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setUserFormError(data?.error || 'Não foi possível salvar o usuário.');
        return;
      }
      if (Array.isArray(data?.users)) setSelectionUsers(data.users);
      if (typeof data?.requireSelectionUser === 'boolean') {
        setRequireSelectionUser(data.requireSelectionUser);
      }
      setShowUserForm(false);
      setEditingUser(null);
      setUserNameInput('');
      setUserLoginInput('');
      setUserPassInput('');
      showMsg(editingUser ? 'Usuário atualizado!' : 'Usuário criado com sucesso!');
    } catch {
      setUserFormError('Erro de conexão ao salvar usuário.');
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: SelectionUserPublic) => {
    try {
      const resp = await fetch(
        `/api/collections/${encodeURIComponent(String(collection.id))}/selection-users/${encodeURIComponent(user.id)}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        }
      );
      const data = await resp.json().catch(() => ({}));
      if (resp.ok) {
        if (Array.isArray(data?.users)) setSelectionUsers(data.users);
        if (typeof data?.requireSelectionUser === 'boolean') {
          setRequireSelectionUser(data.requireSelectionUser);
        }
        showMsg('Usuário removido (as fotos já escolhidas foram mantidas).');
      }
    } catch {
      showMsg('Erro ao remover usuário.');
    }
  };

  const handleCopyUserAccess = (user: SelectionUserPublic) => {
    const galleryUrl = collection?.slug
      ? `${window.location.origin}/?gallery=${encodeURIComponent(String(collection.slug))}`
      : window.location.origin;
    const text =
      `Olá ${user.name}! Para acessar e escolher suas fotos em "${collection?.title || 'sua galeria'}", entre em:\n` +
      `${galleryUrl}\n` +
      `Login: ${user.login}\n` +
      `(Use a senha enviada pelo fotógrafo)`;
    try {
      navigator.clipboard.writeText(text);
      showMsg('Link e login copiados!');
    } catch {}
  };

  return (
    <div className="space-y-3">
      {/* Toggle mandatory login for favorites/album */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-gray-900 dark:text-zinc-100 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#D05634] shrink-0" />
            <span>Exigir login para favoritar</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
            O cliente entra com login e senha antes de marcar fotos favoritas ou montar álbum.
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggleRequireUser}
          aria-pressed={requireSelectionUser}
          className={`w-10 h-5 rounded-full flex items-center p-0.5 shrink-0 cursor-pointer transition-colors ${
            requireSelectionUser ? 'bg-[#D05634]' : 'bg-gray-200 dark:bg-zinc-700'
          }`}
        >
          <div
            className={`w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
              requireSelectionUser ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* User List */}
      <div className="pt-2 border-t border-gray-100 dark:border-zinc-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-gray-600 dark:text-zinc-300">
            Contas criadas ({selectionUsers.length})
          </span>
          <button
            type="button"
            onClick={openCreateUserForm}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF0EB] hover:bg-[#ffe1d7] dark:bg-[#D05634]/20 text-[#D05634] text-[11px] font-bold transition-colors cursor-pointer"
          >
            <UserPlus className="w-3 h-3" />
            <span>Criar</span>
          </button>
        </div>

        {selectionUsers.length === 0 && !showUserForm && (
          <p className="text-[11px] text-gray-500 leading-snug">
            Nenhuma conta criada ainda. Crie um login e senha para salvar a seleção do cliente em qualquer dispositivo.
          </p>
        )}

        {selectionUsers.length > 0 && (
          <div className="space-y-1.5">
            {selectionUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50/70 dark:bg-zinc-800/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-gray-900 dark:text-white truncate">
                    {user.name}
                  </div>
                  <div className="text-[10.5px] text-gray-500 dark:text-zinc-400 truncate">
                    {user.login}
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyUserAccess(user)}
                    title="Copiar link e login"
                    className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-white dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditUserForm(user)}
                    title="Editar usuário / senha"
                    className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-white dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(user)}
                    title="Remover usuário"
                    className="p-1.5 rounded-md text-gray-500 hover:text-red-600 hover:bg-white dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {showUserForm && (
          <form onSubmit={handleSaveUser} className="pt-2 space-y-2">
            <input
              type="text"
              value={userNameInput}
              onChange={(e) => setUserNameInput(e.target.value)}
              placeholder="Nome (ex: Rafaela)"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
            />
            <input
              type="text"
              value={userLoginInput}
              onChange={(e) => setUserLoginInput(e.target.value)}
              placeholder="Login ou e-mail"
              autoComplete="off"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
            />
            <div className="relative">
              <input
                type={showUserPass ? 'text' : 'password'}
                value={userPassInput}
                onChange={(e) => setUserPassInput(e.target.value)}
                placeholder={editingUser ? 'Nova senha (opcional)' : 'Senha (mín. 3 caract.)'}
                autoComplete="new-password"
                className="w-full pl-3 pr-9 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#D05634]"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowUserPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                {showUserPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>

            {userFormError && (
              <div className="text-[11px] text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{userFormError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowUserForm(false);
                  setEditingUser(null);
                  setUserFormError(null);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 text-[11px] font-semibold text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="px-3 py-1.5 rounded-lg bg-[#D05634] hover:bg-[#b84a2b] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                {savingUser && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>{editingUser ? 'Salvar' : 'Criar conta'}</span>
              </button>
            </div>
          </form>
        )}

        {feedback && (
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 pt-1">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </div>
    </div>
  );
};
