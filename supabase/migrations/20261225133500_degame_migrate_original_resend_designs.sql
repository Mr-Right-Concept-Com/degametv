begin;
update public.email_templates set subject='Welcome to DeGame',html_body='<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7"><tr><td align="center" style="padding-top:32px;padding-bottom:32px;padding-left:16px;padding-right:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;"><tr><td style="padding-top:28px;padding-bottom:28px;padding-left:32px;padding-right:32px;background-color:#101820;color:#ffffff;"><p style="margin:0;font-size:22px;line-height:28px;font-weight:bold;color:#ffffff;">DeGame</p></td></tr><tr><td style="padding-top:36px;padding-bottom:36px;padding-left:32px;padding-right:32px;"><h1 style="margin-top:0;margin-bottom:16px;font-size:26px;line-height:34px;color:#17191c;">Welcome to DeGame</h1><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Hi {{user_name}},</p><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Your account is ready. We''re glad you''re here.</p><p style="margin-top:0;margin-bottom:24px;font-size:16px;line-height:25px;color:#343a40;">Discover creators, join live experiences and find stories worth your time.</p><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#e8b84a" style="background-color:#e8b84a;"><a href="{{action_url}}" style="display:inline-block;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;font-size:15px;line-height:20px;font-weight:bold;color:#101820;text-decoration:none;">Explore DeGame</a></td></tr></table><p style="margin-top:28px;margin-bottom:0;font-size:13px;line-height:21px;color:#6b7280;">If you need help, contact <a href="mailto:{{support_email}}" style="color:#34495e;">{{support_email}}</a>.</p></td></tr><tr><td style="padding-top:20px;padding-bottom:20px;padding-left:32px;padding-right:32px;border-top:1px solid #e5e7eb;"><p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">© DeGame. Real people. Real stories. Real experiences.</p></td></tr></table></td></tr></table>',text_body='DeGame


Welcome to DeGame

Hi {{user_name}},

Your account is ready. We''re glad you''re here.

Discover creators, join live experiences and find stories worth your time.

Explore DeGame {{action_url}}

If you need help, contact {{support_email}} {{support_email}}.

© DeGame. Real people. Real stories. Real experiences.',status='published',version=2,updated_at=now() where slug='degame-welcome';
insert into public.email_template_versions(template_id,version,subject,html_body,text_body,published_by) select id,2,subject,html_body,text_body,null from public.email_templates where slug='degame-welcome' on conflict(template_id,version) do nothing;
update public.email_templates set subject='Verify your DeGame email address',html_body='<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7"><tr><td align="center" style="padding-top:32px;padding-bottom:32px;padding-left:16px;padding-right:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;"><tr><td style="padding-top:28px;padding-bottom:28px;padding-left:32px;padding-right:32px;background-color:#101820;color:#ffffff;"><p style="margin:0;font-size:22px;line-height:28px;font-weight:bold;color:#ffffff;">DeGame</p></td></tr><tr><td style="padding-top:36px;padding-bottom:36px;padding-left:32px;padding-right:32px;"><h1 style="margin-top:0;margin-bottom:16px;font-size:26px;line-height:34px;color:#17191c;">Verify your email</h1><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Hi {{user_name}},</p><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Please confirm this email address to help secure your DeGame account.</p><p style="margin-top:0;margin-bottom:24px;font-size:16px;line-height:25px;color:#343a40;">Use the button below to verify your email address. If you did not create this account, you can ignore this message.</p><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#e8b84a" style="background-color:#e8b84a;"><a href="{{action_url}}" style="display:inline-block;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;font-size:15px;line-height:20px;font-weight:bold;color:#101820;text-decoration:none;">Verify email</a></td></tr></table><p style="margin-top:28px;margin-bottom:0;font-size:13px;line-height:21px;color:#6b7280;">If you need help, contact <a href="mailto:{{support_email}}" style="color:#34495e;">{{support_email}}</a>.</p></td></tr><tr><td style="padding-top:20px;padding-bottom:20px;padding-left:32px;padding-right:32px;border-top:1px solid #e5e7eb;"><p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">© DeGame. Real people. Real stories. Real experiences.</p></td></tr></table></td></tr></table>',text_body='DeGame


Verify your email

Hi {{user_name}},

Please confirm this email address to help secure your DeGame account.

Use the button below to verify your email address. If you did not create this
account, you can ignore this message.

Verify email {{action_url}}

If you need help, contact {{support_email}} {{support_email}}.

© DeGame. Real people. Real stories. Real experiences.',status='published',version=2,updated_at=now() where slug='degame-verify-email';
insert into public.email_template_versions(template_id,version,subject,html_body,text_body,published_by) select id,2,subject,html_body,text_body,null from public.email_templates where slug='degame-verify-email' on conflict(template_id,version) do nothing;
update public.email_templates set subject='Reset your DeGame password',html_body='<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7"><tr><td align="center" style="padding-top:32px;padding-bottom:32px;padding-left:16px;padding-right:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;"><tr><td style="padding-top:28px;padding-bottom:28px;padding-left:32px;padding-right:32px;background-color:#101820;color:#ffffff;"><p style="margin:0;font-size:22px;line-height:28px;font-weight:bold;color:#ffffff;">DeGame</p></td></tr><tr><td style="padding-top:36px;padding-bottom:36px;padding-left:32px;padding-right:32px;"><h1 style="margin-top:0;margin-bottom:16px;font-size:26px;line-height:34px;color:#17191c;">Reset your password</h1><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Hi {{user_name}},</p><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">We received a request to reset the password for your DeGame account.</p><p style="margin-top:0;margin-bottom:24px;font-size:16px;line-height:25px;color:#343a40;">If you requested this change, use the secure link below. If you did not request it, you can ignore this email.</p><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#e8b84a" style="background-color:#e8b84a;"><a href="{{action_url}}" style="display:inline-block;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;font-size:15px;line-height:20px;font-weight:bold;color:#101820;text-decoration:none;">Reset password</a></td></tr></table><p style="margin-top:28px;margin-bottom:0;font-size:13px;line-height:21px;color:#6b7280;">If you need help, contact <a href="mailto:{{support_email}}" style="color:#34495e;">{{support_email}}</a>.</p></td></tr><tr><td style="padding-top:20px;padding-bottom:20px;padding-left:32px;padding-right:32px;border-top:1px solid #e5e7eb;"><p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">© DeGame. Real people. Real stories. Real experiences.</p></td></tr></table></td></tr></table>',text_body='DeGame


Reset your password

Hi {{user_name}},

We received a request to reset the password for your DeGame account.

If you requested this change, use the secure link below. If you did not request
it, you can ignore this email.

Reset password {{action_url}}

If you need help, contact {{support_email}} {{support_email}}.

© DeGame. Real people. Real stories. Real experiences.',status='published',version=2,updated_at=now() where slug='degame-password-reset';
insert into public.email_template_versions(template_id,version,subject,html_body,text_body,published_by) select id,2,subject,html_body,text_body,null from public.email_templates where slug='degame-password-reset' on conflict(template_id,version) do nothing;
update public.email_templates set subject='Your creator journey starts here',html_body='<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7"><tr><td align="center" style="padding-top:32px;padding-bottom:32px;padding-left:16px;padding-right:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;"><tr><td style="padding-top:28px;padding-bottom:28px;padding-left:32px;padding-right:32px;background-color:#101820;color:#ffffff;"><p style="margin:0;font-size:22px;line-height:28px;font-weight:bold;color:#ffffff;">DeGame</p></td></tr><tr><td style="padding-top:36px;padding-bottom:36px;padding-left:32px;padding-right:32px;"><h1 style="margin-top:0;margin-bottom:16px;font-size:26px;line-height:34px;color:#17191c;">Your creator journey starts here</h1><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Hi {{user_name}},</p><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Welcome to the DeGame creator community.</p><p style="margin-top:0;margin-bottom:24px;font-size:16px;line-height:25px;color:#343a40;">Complete your creator profile, prepare your first experience and share your work with your audience.</p><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#e8b84a" style="background-color:#e8b84a;"><a href="{{action_url}}" style="display:inline-block;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;font-size:15px;line-height:20px;font-weight:bold;color:#101820;text-decoration:none;">Open Creator Studio</a></td></tr></table><p style="margin-top:28px;margin-bottom:0;font-size:13px;line-height:21px;color:#6b7280;">If you need help, contact <a href="mailto:{{support_email}}" style="color:#34495e;">{{support_email}}</a>.</p></td></tr><tr><td style="padding-top:20px;padding-bottom:20px;padding-left:32px;padding-right:32px;border-top:1px solid #e5e7eb;"><p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">© DeGame. Real people. Real stories. Real experiences.</p></td></tr></table></td></tr></table>',text_body='DeGame


Your creator journey starts here

Hi {{user_name}},

Welcome to the DeGame creator community.

Complete your creator profile, prepare your first experience and share your work
with your audience.

Open Creator Studio {{action_url}}

If you need help, contact {{support_email}} {{support_email}}.

© DeGame. Real people. Real stories. Real experiences.',status='published',version=2,updated_at=now() where slug='degame-creator-onboarding';
insert into public.email_template_versions(template_id,version,subject,html_body,text_body,published_by) select id,2,subject,html_body,text_body,null from public.email_templates where slug='degame-creator-onboarding' on conflict(template_id,version) do nothing;
update public.email_templates set subject='Your DeGame payment receipt',html_body='<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7"><tr><td align="center" style="padding-top:32px;padding-bottom:32px;padding-left:16px;padding-right:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;"><tr><td style="padding-top:28px;padding-bottom:28px;padding-left:32px;padding-right:32px;background-color:#101820;color:#ffffff;"><p style="margin:0;font-size:22px;line-height:28px;font-weight:bold;color:#ffffff;">DeGame</p></td></tr><tr><td style="padding-top:36px;padding-bottom:36px;padding-left:32px;padding-right:32px;"><h1 style="margin-top:0;margin-bottom:16px;font-size:26px;line-height:34px;color:#17191c;">Payment received</h1><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Hi {{user_name}},</p><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Your payment has been recorded successfully.</p><p style="margin-top:0;margin-bottom:24px;font-size:16px;line-height:25px;color:#343a40;">Reference: {{order_reference}}<br>Amount: {{currency}} {{receipt_amount}}. Keep this email for your records.</p><p style="margin-top:28px;margin-bottom:0;font-size:13px;line-height:21px;color:#6b7280;">If you need help, contact <a href="mailto:{{support_email}}" style="color:#34495e;">{{support_email}}</a>.</p></td></tr><tr><td style="padding-top:20px;padding-bottom:20px;padding-left:32px;padding-right:32px;border-top:1px solid #e5e7eb;"><p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">© DeGame. Real people. Real stories. Real experiences.</p></td></tr></table></td></tr></table>',text_body='DeGame


Payment received

Hi {{user_name}},

Your payment has been recorded successfully.

Reference: {{order_reference}}
Amount: {{currency}} {{receipt_amount}}. Keep this email for your records.

If you need help, contact {{support_email}} {{support_email}}.

© DeGame. Real people. Real stories. Real experiences.',status='published',version=2,updated_at=now() where slug='degame-payment-receipt';
insert into public.email_template_versions(template_id,version,subject,html_body,text_body,published_by) select id,2,subject,html_body,text_body,null from public.email_templates where slug='degame-payment-receipt' on conflict(template_id,version) do nothing;
update public.email_templates set subject='An experience is coming up on DeGame',html_body='<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7"><tr><td align="center" style="padding-top:32px;padding-bottom:32px;padding-left:16px;padding-right:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;"><tr><td style="padding-top:28px;padding-bottom:28px;padding-left:32px;padding-right:32px;background-color:#101820;color:#ffffff;"><p style="margin:0;font-size:22px;line-height:28px;font-weight:bold;color:#ffffff;">DeGame</p></td></tr><tr><td style="padding-top:36px;padding-bottom:36px;padding-left:32px;padding-right:32px;"><h1 style="margin-top:0;margin-bottom:16px;font-size:26px;line-height:34px;color:#17191c;">Your upcoming DeGame experience</h1><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">Hi {{user_name}},</p><p style="margin-top:0;margin-bottom:16px;font-size:16px;line-height:25px;color:#343a40;">You have an event coming up: {{event_title}}.</p><p style="margin-top:0;margin-bottom:24px;font-size:16px;line-height:25px;color:#343a40;">Event details: {{event_date}}. Visit DeGame to view the event and join when it begins.</p><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#e8b84a" style="background-color:#e8b84a;"><a href="{{action_url}}" style="display:inline-block;padding-top:14px;padding-bottom:14px;padding-left:22px;padding-right:22px;font-size:15px;line-height:20px;font-weight:bold;color:#101820;text-decoration:none;">View event</a></td></tr></table><p style="margin-top:28px;margin-bottom:0;font-size:13px;line-height:21px;color:#6b7280;">If you need help, contact <a href="mailto:{{support_email}}" style="color:#34495e;">{{support_email}}</a>.</p></td></tr><tr><td style="padding-top:20px;padding-bottom:20px;padding-left:32px;padding-right:32px;border-top:1px solid #e5e7eb;"><p style="margin:0;font-size:12px;line-height:18px;color:#6b7280;">© DeGame. Real people. Real stories. Real experiences.</p></td></tr></table></td></tr></table>',text_body='DeGame


Your upcoming DeGame experience

Hi {{user_name}},

You have an event coming up: {{event_title}}.

Event details: {{event_date}}. Visit DeGame to view the event and join when it
begins.

View event {{action_url}}

If you need help, contact {{support_email}} {{support_email}}.

© DeGame. Real people. Real stories. Real experiences.',status='published',version=2,updated_at=now() where slug='degame-live-event';
insert into public.email_template_versions(template_id,version,subject,html_body,text_body,published_by) select id,2,subject,html_body,text_body,null from public.email_templates where slug='degame-live-event' on conflict(template_id,version) do nothing;
commit;