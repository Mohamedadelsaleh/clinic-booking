import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { getDb } from '@/lib/db';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  pages: { signIn: '/signin' },
  providers: [
    CredentialsProvider({
      name: 'Reception',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;
        const db = await getDb();
        const user = await db.collection('users').findOne({ email: credentials.email.toLowerCase() });
        if (!user) return null;
        const stored = String(user.passwordHash ?? '');
        const ok = stored.startsWith('plain:')
          ? stored.slice(6) === credentials.password
          : false;
        if (!ok) return null;
        return { id: String(user._id), email: user.email, name: user.name, role: user.role } as never;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) (token as { role?: string }).role = (user as { role?: string }).role;
      return token;
    },
    async session({ session, token }) {
      if (session.user) (session.user as { role?: string }).role = (token as { role?: string }).role;
      return session;
    },
  },
};
