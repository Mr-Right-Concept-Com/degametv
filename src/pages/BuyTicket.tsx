≤◊h∫◊.∂ÿ^ï´-„M4°˛˚˜ç ◊¨          <p className="text-sm text-muted-foreground">Payment is verified. Your live event ticket is attached to your account, or a secure claim link has been sent to your email if you checked out as a guest.</p>
                <Button asChild className="w-full rounded-full"><Link to="/tickets">Open My Tickets</Link></Button>
                <Button asChild variant="outline" className="w-full rounded-full"><Link to="/cinema">Browse screenings</Link></Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Confirmation */}
          {step === 'confirmation' && confirmation && (
            <Card className="animate-fade-in border-success/30">
              <CardContent className="p-6 sm:p-8 text-center">
                <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4 animate-scale-in">
                  <Check className="w-7 h-7 text-success" />
                </div>
                <h2 className="text-xl font-bold mb-1">You're In! üéâ</h2>
                <p className="text-sm text-muted-foreground mb-5">
                  {confirmation.emailSent ? `A watch link was sent to ${email}.` : `Email delivery has not been confirmed. Use the secure watch link below for ${email}.`}
                </p>

                <div className="bg-secondary/50 p-4 rounded-xl mb-5 text-left space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Movie</span><span className="font-medium">{screening.title}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Location</span><span className="capitalize">{location}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Total charged</span><span className="font-bold text-primary">{confirmation.currency || currency} {Number(confirmation.price ?? total).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Ticket</span><span className="font-mono text-xs">{confirmation.ticketCode}</span></div>
                </div>

                <div className="space-y-2.5">
                  <Button className="w-full rounded-full h-11" asChild>
                    <Link to={`/watch/${confirmation.watchCode}?email=${encodeURIComponent(email)}`}>
                      ‚ñ∂ Watch Now
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full rounded-full h-10" asChild>
                    <Link to="/tickets">My Tickets</Link>
                  </Button>
                  <Button variant="ghost" className="w-full rounded-full h-10" asChild>
                    <Link to="/">Back to Home</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
