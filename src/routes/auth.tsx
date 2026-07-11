import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { lovable } from "@/integrations/lovable";

const searchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — Subha Om Enterprises" },
      { name: "description", content: "Sign in or create your wholesale account with Subha Om Enterprises." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const [tab, setTab] = useState("signin");
  const [busy, setBusy] = useState(false);

  const [showPw, setShowPw] = useState(false);

  // sign in
  const [siEmail, setSiEmail] = useState("");
  const [siPw, setSiPw] = useState("");

  // sign up
  const [suName, setSuName] = useState("");
  const [suPhone, setSuPhone] = useState("");
  const [suEmail, setSuEmail] = useState("");
  const [suPw, setSuPw] = useState("");

  // forgot
  const [fpEmail, setFpEmail] = useState("");

  // reset (from recovery link)
  const [recovery, setRecovery] = useState(false);
  const [newPw, setNewPw] = useState("");

  async function redirectAfterAuth(userId: string) {
    if (redirect) return navigate({ to: redirect });
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    const isAdmin = ((data ?? []) as { role: string }[]).some((r) => r.role === "admin");
    navigate({ to: isAdmin ? "/admin" : "/" });
  }

  useEffect(() => {
    // Detect password recovery link
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    if (hash.includes("type=recovery")) {
      setRecovery(true);
      setTab("reset");
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user && !hash.includes("type=recovery")) {
        redirectAfterAuth(session.user.id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: siEmail, password: siPw });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Signed in");
    if (data.user) await redirectAfterAuth(data.user.id);
  }

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    if (suPw.length < 6) return toast.error("Password must be at least 6 characters");
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: suEmail,
      password: suPw,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: suName, phone: suPhone },
      },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Account created. Check your email to verify, then sign in.");
    setTab("signin");
    setSiEmail(suEmail);
  }

  async function forgot(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(fpEmail, {
      redirectTo: window.location.origin + "/auth",
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password reset email sent");
  }

  async function resetPw(e: React.FormEvent) {
    e.preventDefault();
    if (newPw.length < 6) return toast.error("Password must be at least 6 characters");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated. You're signed in.");
    navigate({ to: "/" });
  }

  async function googleSignIn() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/auth" + (redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""),
    });
    if (result.error) {
      setBusy(false);
      return toast.error(result.error.message ?? "Google sign-in failed");
    }
    if (result.redirected) return;
    // Session set — resolve role and redirect
    const { data } = await supabase.auth.getUser();
    setBusy(false);
    if (data.user) await redirectAfterAuth(data.user.id);
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-primary/95 to-primary text-primary-foreground">
        <div className="flex items-center gap-2">
          <div className="grid size-10 place-items-center rounded-xl bg-white/15 backdrop-blur font-bold">SO</div>
          <div>
            <div className="font-bold">Subha Om Enterprises</div>
            <div className="text-xs opacity-80 uppercase tracking-widest">Wholesale Kirana</div>
          </div>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight max-w-md">
            Nepal's wholesale kirana ordering, made simple.
          </h1>
          <p className="mt-4 max-w-md text-white/85">
            Browse rice, oils, spices, snacks and household essentials at wholesale prices. Place orders
            online and confirm instantly on WhatsApp.
          </p>
        </div>
        <div className="text-xs opacity-75">
          © {new Date().getFullYear()} Subha Om Enterprises. Nepal.
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader>
            <CardTitle>Welcome</CardTitle>
            <CardDescription>Sign in or create a wholesale account</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Sign up</TabsTrigger>
                <TabsTrigger value="forgot">Forgot</TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <form onSubmit={signIn} className="space-y-4 pt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="si-email">Email</Label>
                    <Input id="si-email" type="email" required value={siEmail} onChange={(e) => setSiEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="si-pw">Password</Label>
                      <button type="button" onClick={() => setTab("forgot")} className="text-xs text-primary hover:underline">
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Input id="si-pw" type={showPw ? "text" : "password"} required value={siPw} onChange={(e) => setSiPw(e.target.value)} />
                      <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">
                        {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                  <Button className="w-full" disabled={busy}>
                    {busy && <Loader2 className="mr-2 size-4 animate-spin" />} Sign in
                  </Button>
                  <div className="flex items-center gap-3 py-1">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-xs text-muted-foreground">OR</span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={googleSignIn}>
                    <svg className="mr-2 size-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
                    Continue with Google
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={signUp} className="space-y-4 pt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Full name</Label>
                      <Input required value={suName} onChange={(e) => setSuName(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Phone</Label>
                      <Input required value={suPhone} onChange={(e) => setSuPhone(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input type="email" required value={suEmail} onChange={(e) => setSuEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Password</Label>
                    <div className="relative">
                      <Input type={showPw ? "text" : "password"} required minLength={6} value={suPw} onChange={(e) => setSuPw(e.target.value)} />
                      <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">
                        {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                  <Button className="w-full" disabled={busy}>
                    {busy && <Loader2 className="mr-2 size-4 animate-spin" />} Create account
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="forgot">
                {recovery ? (
                  <form onSubmit={resetPw} className="space-y-4 pt-4">
                    <div className="space-y-1.5">
                      <Label>New password</Label>
                      <div className="relative">
                        <Input type={showPw ? "text" : "password"} required minLength={6} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
                        <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">
                          {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                    </div>
                    <Button className="w-full" disabled={busy}>
                      {busy && <Loader2 className="mr-2 size-4 animate-spin" />} Update password
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={forgot} className="space-y-4 pt-4">
                    <div className="space-y-1.5">
                      <Label>Email</Label>
                      <Input type="email" required value={fpEmail} onChange={(e) => setFpEmail(e.target.value)} />
                    </div>
                    <Button className="w-full" disabled={busy}>
                      {busy && <Loader2 className="mr-2 size-4 animate-spin" />} Send reset link
                    </Button>
                  </form>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
