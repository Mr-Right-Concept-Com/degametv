²×hº×.¶Ø^•«-ãM4¡ý»ÓoÊ×¬ <h2 className="font-semibold">Verify your email to finish creating your account</h2>
              <p className="mt-1 text-sm text-muted-foreground">We sent a confirmation link to {email.trim().toLowerCase()}. Open it on this device to activate your account. You can return here to sign in if the link opens elsewhere.</p>
              <Button type="button" variant="outline" className="mt-3 w-full" disabled={resetLoading} onClick={async () => {
                setResetLoading(true);
                try {
                  const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: window.location.origin + '/auth?next=' + encodeURIComponent(returnTo) } });
                  if (error) throw error;
                  toast.success('A new verification email has been sent.');
                } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Could not resend verification email.'); }
                finally { if (isMounted.current) setResetLoading(false); }
              }}>{resetLoading ? 'Sendingâ€¦' : 'Resend verification email'}</Button>
            </section>
          )}
          <p className="mt-5 text-center text-xs text-muted-foreground">Email verification helps protect account access. You can explore DeGame as a viewer first and apply for Creator or Studio access separately.</p>
          {/* Toggle */}
          <p className="text-center mt-6 text-muted-foreground">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setErrors({});
                setConfirmationPending(false);
                setConfirmPassword('');
                setAcceptedTerms(false);
              }}
              className="text-primary hover:underline font-medium"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:flex flex-1 relative bg-card">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-background" />
        <div className="absolute inset-0 flex items-center justify-center p-12">
          <div className="text-center">
            <div className="w-32 h-32 mx-auto mb-8 rounded-full bg-gradient-primary flex items-center justify-center animate-float">
              <Play className="w-16 h-16 text-white fill-white" />
            </div>
            <h2 className="text-3xl font-display font-bold mb-4">
              Stream Without Limits
            </h2>
            <p className="text-muted-foreground max-w-md">
              Access thousands of movies, series, live events, and exclusive cinema experiences.
              Your entertainment, your way.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
