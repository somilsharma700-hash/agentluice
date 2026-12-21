"use client";
/* react-hook-form + zod resolver: inline validation, server action unchanged. */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { inputCls } from "@/components/ui-primitives";

const schema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().trim().max(20, "That phone number looks too long.")
    .refine((v) => {
      if (!v) return true;
      const d = v.replace(/[\s()-]/g, "").replace(/^\+91/, "").replace(/^91(?=\d{10}$)/, "");
      return /^[6-9]\d{9}$/.test(d);
    }, "Enter a 10-digit mobile number starting with 6–9 (with or without +91).")
    .optional(),
  business: z.string().optional(),
  interest: z.string().optional(),
  message: z.string().optional(),
  website: z.string().optional(),
  consent: z.literal(true, { message: "Please tick this so we may contact you." }),
});
type Values = z.infer<typeof schema>;
const labelCls = "text-sm font-semibold text-ink";
const errCls = "mt-1.5 text-sm font-medium text-danger";

export function ContactForm({ action }: { action: (formData: FormData) => Promise<void> }) {
  const { register, trigger, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
  return (
    <form action={action} onSubmit={async (e) => { if (!(await trigger())) e.preventDefault(); }} className="space-y-6" noValidate>
      <IdemField />
      <div>
        <label htmlFor="c-name" className={labelCls}>Your name</label>
        <input id="c-name" autoComplete="name" required maxLength={80}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "c-name-error" : undefined}
          className={`${inputCls} mt-2 ${errors.name ? "border-danger" : ""}`} {...register("name")} />
        {errors.name && <p id="c-name-error" className={errCls} role="alert">{errors.name.message}</p>}
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="c-email" className={labelCls}>Email</label>
          <input id="c-email" type="email" autoComplete="email" required maxLength={160}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "c-email-error" : undefined}
            className={`${inputCls} mt-2 ${errors.email ? "border-danger" : ""}`} {...register("email")} />
          {errors.email && <p id="c-email-error" className={errCls} role="alert">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="c-phone" className={labelCls}>Phone / WhatsApp</label>
          <input id="c-phone" type="tel" autoComplete="tel" maxLength={20} placeholder="+91 …"
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? "c-phone-error" : undefined}
            className={`${inputCls} mt-2 ${errors.phone ? "border-danger" : ""}`} {...register("phone")} />
          {errors.phone && <p id="c-phone-error" className={errCls} role="alert">{errors.phone.message}</p>}
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="c-business" className={labelCls}>Business name</label>
          <input id="c-business" autoComplete="organization" className={`${inputCls} mt-2`} {...register("business")} />
        </div>
        <div>
          <label htmlFor="c-interest" className={labelCls}>I am interested in</label>
          <select id="c-interest" className={`${inputCls} mt-2`} {...register("interest")}>
            <option>Website</option><option>WhatsApp</option><option>Social Media</option>
            <option>Ads</option><option value="GEO / AI">Google & AI listing (GEO)</option><option>General</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="c-message" className={labelCls}>Message</label>
        <textarea id="c-message" rows={5} className={`${inputCls} mt-2`} placeholder="What does your business do, and what do you need?" {...register("message")} />
      </div>
      <div className="hidden" aria-hidden="true"><label>Leave this empty<input tabIndex={-1} autoComplete="off" {...register("website")} /></label></div>
      <div>
        <label className="flex items-start gap-2.5 border-t border-line pt-5 text-sm leading-relaxed text-ink-soft">
          <input type="checkbox" required
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "c-consent-error" : undefined}
            className="mt-0.5 h-4 w-4 shrink-0 accent-accent" {...register("consent")} />
          <span>You may contact me about this enquiry by phone, WhatsApp or email.</span>
        </label>
        {errors.consent && <p id="c-consent-error" className={errCls} role="alert">{errors.consent.message}</p>}
      </div>
      <SubmitButton pendingLabel="Sending…">Send enquiry</SubmitButton>
    </form>
  );
}
