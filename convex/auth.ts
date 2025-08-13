import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import { Anonymous } from "@convex-dev/auth/providers/Anonymous";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Password, Anonymous],
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      if (args.existingUserId) {
        const existingUser = await ctx.db.get(args.existingUserId);
        const userData = {
          ...existingUser,
          ...args.profile,
          role: existingUser?.role ?? "user",
        };
        await ctx.db.patch(args.existingUserId, userData);
        return args.existingUserId;
      } else {
        const userData = {
          ...args.profile,
          role: "user",
        };
        return await ctx.db.insert("users", userData);
      }
    },
  },
});
