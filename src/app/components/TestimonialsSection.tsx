"use client";

import { MessageCircle, Star, Quote, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "swiper/css/effect-fade";

const TESTIMONIALS = [
    {
        id: "1",
        name: "FABIAN VAN DONK",
        role: "GFM",
        description: "We joined Thailand 2017 & Malaysia 2018. 2017 was our first annual meeting and we had meet good agents & people. For GFM 2018 was more that we want to establish a stable agency network and we want to use IGLA partners and that they will use us GFM. We found good partners in the network.",
        image: "/images/testimonial-1.jpg"
    },
    {
        id: "2",
        name: "BINISH",
        role: "Trelog",
        description: "As a person fortunate enough to attend many large global conferences viz FIATA, WCA etc every year I can say IGLA is one of the best interactive, well organized & well focused freight forwarding Network conferences. As a comparatively small group, participants can interact very closely & able to build up good personal and biz relationship among IGLA colleagues",
        image: "/images/testimonial-2.jpg"
    },
    {
        id: "3",
        name: "MARLOND ANTUNEZ",
        role: "CNW America Representations",
        description: "I participated in IGLA annual conference on 2017 and it was a marvelous experience!! Meet people from far away with the same targets and objectives generates a synergy of business and cooperativeness that enhance the excellence of this great conference.",
        image: "/images/testimonial-3.jpg"
    },
    {
        id: "4",
        name: "FRANCISCO GARCIA",
        role: "Total Freight Worldwide",
        description: "I have participated in the last two conferences and the truth is that they have been very fruitful, first because I have known agents with important potential with whom I am currently working.",
        image: "/images/testimonial-4.jpg"
    }
];

export default function TestimonialsSection() {
    return (
        <section className="py-20 bg-gradient-to-br from-[#2d5a4a] via-[#1e3d32] to-[#2d5a4a] relative overflow-hidden">
            {}
            <div className="absolute inset-0 opacity-5">
                <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl"></div>
            </div>

            <div className="container mx-auto px-4 md:px-8 relative z-10">
                <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
                    {}
                    <div>
                        <div className="inline-flex items-center gap-2 bg-[#c6ff00] rounded-full px-4 py-2 mb-6">
                            <MessageCircle className="text-gray-800" size={18} />
                            <span className="text-gray-800 font-medium text-sm">feedback</span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
                            Trusted by
                            <br />
                            global partners.
                        </h2>
                    </div>

                    {}
                    <div className="relative w-full min-w-0 group">
                        <Swiper
                            modules={[Autoplay, Navigation, Pagination, EffectFade]}
                            spaceBetween={30}
                            slidesPerView={1}
                            effect="fade"
                            fadeEffect={{ crossFade: true }}
                            loop={true}
                            autoplay={{
                                delay: 5000,
                                disableOnInteraction: false,
                            }}
                            pagination={{
                                clickable: true,
                                bulletClass: 'swiper-pagination-bullet !bg-white !opacity-50',
                                bulletActiveClass: 'swiper-pagination-bullet-active !opacity-100 !bg-[#c6ff00]'
                            }}
                            navigation={{
                                nextEl: ".swiper-button-next-testimonial",
                                prevEl: ".swiper-button-prev-testimonial",
                            }}
                            className="!overflow-visible"
                        >
                            {TESTIMONIALS.map((testimonial) => (
                                <SwiperSlide key={testimonial.id}>
                                    <article className="bg-white/95 backdrop-blur-md rounded-2xl p-8 md:p-10 shadow-2xl border border-white/20 flex flex-col justify-between min-h-[340px]">
                                        <div>
                                            <div className="flex items-center justify-between mb-6">
                                                <div className="w-12 h-12 rounded-xl bg-[#2d5a4a]/10 flex items-center justify-center text-[#2d5a4a]">
                                                    <Quote size={24} />
                                                </div>
                                                <div className="flex gap-1 text-amber-400" aria-label="5 out of 5 stars">
                                                    {[...Array(5)].map((_, idx) => (
                                                        <Star key={idx} size={16} fill="currentColor" />
                                                    ))}
                                                </div>
                                            </div>
                                            <blockquote className="text-gray-700 text-base md:text-lg leading-relaxed mb-8 font-normal">
                                                &ldquo;{testimonial.description}&rdquo;
                                            </blockquote>
                                        </div>
                                        <div className="flex items-center gap-4 pt-6 border-t border-gray-100">
                                            <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-[#c6ff00] shrink-0 bg-gray-100">
                                                <Image
                                                    src={testimonial.image}
                                                    alt={`${testimonial.name} - ${testimonial.role}`}
                                                    fill
                                                    className="object-cover"
                                                    sizes="56px"
                                                />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-900 text-base tracking-wide">
                                                    {testimonial.name}
                                                </h3>
                                                <p className="text-sm text-[#2d5a4a] font-medium">
                                                    {testimonial.role}
                                                </p>
                                            </div>
                                        </div>
                                    </article>
                                </SwiperSlide>
                            ))}
                        </Swiper>

                        {}
                        <div className="swiper-button-prev-testimonial absolute -left-8 md:-left-12 top-1/2 -translate-y-1/2 z-20 cursor-pointer text-white hover:text-[#c6ff00] transition-colors hover:scale-110 hidden md:block">
                            <ChevronLeft size={64} strokeWidth={2.5} />
                        </div>
                        <div className="swiper-button-next-testimonial absolute -right-8 md:-right-12 top-1/2 -translate-y-1/2 z-20 cursor-pointer text-white hover:text-[#c6ff00] transition-colors hover:scale-110 hidden md:block">
                            <ChevronRight size={64} strokeWidth={2.5} />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
