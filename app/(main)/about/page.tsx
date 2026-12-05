"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Assets
import AboutHeroImage from "@/assets/img/about/about-theame-img.png";
import TeamImage1 from "@/assets/img/about/team1.png";
import TeamImage2 from "@/assets/img/about/team2.png";
import GalleryImage1 from "@/assets/img/about/gallery1.png";
import GalleryImage2 from "@/assets/img/about/gallery2.png";
import GalleryImage3 from "@/assets/img/about/gallery3.png";
import GalleryImage4 from "@/assets/img/about/gallery4.png";
import ContactBg from "@/assets/img/about/contact-bg.png";

const AboutPage: React.FC = () => {
  const counterStatsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let ctx = gsap.context(() => {
      // Counter Counting logic
      const counterNumbers = counterStatsRef.current?.querySelectorAll(".nmbr");
      if (counterNumbers && counterNumbers.length > 0) {
        counterNumbers.forEach((counter) => {
          const target = parseInt(counter.getAttribute("data-target") || "0");
          ScrollTrigger.create({
            trigger: counterStatsRef.current,
            start: "top 80%",
            toggleActions: "play none none none",
            onEnter: () => {
              gsap.fromTo(counter, { innerText: 0 }, {
                innerText: target,
                duration: 2,
                ease: "power1.out",
                snap: { innerText: 1 },
                onUpdate: function () {
                  const val = Math.floor(parseFloat(this.targets()[0].innerText));
                  if (target >= 10000) {
                    const str = val.toString();
                    const formatted =
                      str.length <= 3
                        ? str
                        : `${str.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${str.slice(-3)}`;
                    counter.textContent = formatted;
                  } else {
                    counter.textContent = val.toString();
                  }
                },
              });
            },
          });
        });
      }

      // Simple Fade Up for all sections
      const items = [
        ".about_us .wrapper",
        ".about_us .contact_theame",
        ".counter_box1",
        ".counter_box2",
        ".counter_box3",
        ".counter_box4",
        ".overview_details",
        ".team"
      ];

      items.forEach(sel => {
        gsap.fromTo(sel, { y: 50, opacity: 0 }, {
          y: 0,
          opacity: 1,
          duration: 1,
          scrollTrigger: {
            trigger: sel,
            start: "top 90%",
            toggleActions: "play none none none",
          },
        });
      });

      setTimeout(() => ScrollTrigger.refresh(), 500);
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="about_page_wrapper overflow-hidden pb-20">
      {/* About Start */}
      <div className="about_us bg-[var(--secondary-color)] text-center pt-5 overflow-hidden">
        <div className="custom-container">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="w-full flex g-2 items-stretch">
              <div className="wrapper w-full">
                <div
                  className="breadcrumb flex flex-col justify-center w-full rounded-[24px_0px_24px_24px] p-[50px_24px] m-0 bg-no-repeat bg-right relative overflow-hidden"
                  style={{ backgroundColor: "var(--primary-color)" }}
                >
                  <div
                    className="absolute inset-0 opacity-20 pointer-events-none bg-right bg-no-repeat"
                    style={{
                      backgroundImage: `url(${ContactBg.src})`,
                      backgroundSize: "contain",
                    }}
                  ></div>
                  <div className="wrapper w-full h-full relative z-10">
                    <h2 className="title text-[38px] font-bold font-primary text-[var(--secondary-color)] mb-[10px] uppercase">
                      ABOUT US
                    </h2>
                    <div className="wrap inline-block bg-[var(--text-1)] px-3 py-1.5 rounded-full">
                      <ul className="breadcrumb_item flex items-center justify-center gap-2.5">
                        <li>
                          <Link
                            href="/"
                            className="item flex justify-center items-center font-primary text-[14px] font-normal uppercase !text-secondary transition-all duration-300 cursor-pointer"
                          >
                            HOME
                          </Link>
                        </li>
                        <li>
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="var(--primary-color)"
                            strokeWidth="3"
                          >
                            <polyline points="9 18 15 12 9 6"></polyline>
                          </svg>
                        </li>
                        <li>
                          <span className="active_item item flex justify-center items-center font-primary text-[14px] font-normal uppercase text-[var(--secondary-color)] cursor-pointer">
                            ABOUT US
                          </span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
                <h3 className="des text-[18px] font-primary font-medium text-[var(--text-2)] m-0 pt-5 text-left">
                  Utilizing advanced construction tools, equipment, and
                  techniques for efficiency and innovation.
                </h3>
              </div>
            </div>
            <div className="w-full lg:w-1/2 flex items-stretch mt-5 lg:mt-0">
              <div className="contact_theame w-full rounded-[24px_25px_24px_0px] overflow-hidden relative min-h-[300px]">
                <Image
                  src={AboutHeroImage}
                  alt="About Hero"
                  fill
                  className="w-full h-full object-cover bg-center bg-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* About End */}

      {/* Project Overview Start */}
      <div className="project_overview mt-[60px]">
        <div className="custom-container">
          <div className="count_container space-y-10">
            {/* Full-Width Counter Grid at Top */}
            <div className="w-full">
              <div
                ref={counterStatsRef}
                className="stats grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 w-full"
              >
                <div className="stats_item counter_box1 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="550000"
                    >
                      0
                    </span>
                    <span className="suffix text-[var(--primary-color)]">
                      +
                    </span>
                  </h2>
                  <p className="counter_title !text-[var(--text-2)] text-xs sm:text-sm font-semibold font-[var(--secondary-font)] uppercase tracking-wider mt-1">
                    Total Tenders
                  </p>
                </div>
                <div className="stats_item counter_box2 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="700"
                    >
                      0
                    </span>
                    <span className="suffix text-[var(--primary-color)]">
                      +
                    </span>
                  </h2>
                  <p className="counter_title text-xs sm:text-sm font-semibold !text-[var(--text-2)] font-[var(--secondary-font)] uppercase tracking-wider mt-1">
                    Design Clients
                  </p>
                </div>
                <div className="stats_item counter_box3 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="98"
                    >
                      0
                    </span>
                    <span className="suffix text-[var(--primary-color)] percent text-[22px] sm:text-[28px] font-bold">
                      %
                    </span>
                  </h2>
                  <p className="counter_title text-xs sm:text-sm font-semibold !text-[var(--text-2)] font-[var(--secondary-font)] uppercase tracking-wider mt-1">
                    Success Rate
                  </p>
                </div>
                <div className="stats_item counter_box4 flex flex-col items-center justify-center bg-[var(--secondary-color)] py-6 px-3 rounded-xl text-center shadow-md border border-emerald-100">
                  <h2 className="count flex items-center gap-1 text-[26px] sm:text-[34px] xl:text-[40px] font-primary font-bold whitespace-nowrap">
                    <span
                      className="nmbr font-primary text-[var(--text-1)]"
                      data-target="200"
                    >
                      0
                    </span>
                    <span className="suffix text-[var(--primary-color)]">
                      +
                    </span>
                  </h2>
                  <p className="counter_title text-xs sm:text-sm font-semibold !text-[var(--text-2)] font-[var(--secondary-font)] uppercase tracking-wider mt-1">
                    Projects
                  </p>
                </div>
              </div>
            </div>

            {/* Full-Width Overview Details Below Counter Grid (Bangla) */}
            <div className="w-full">
              <div className="overview_details bg-white rounded-2xl border border-emerald-100/90 shadow-sm p-6 sm:p-8 font-bangla">
                <div className="heading_wrap">
                  <h2 className="title text-[22px] sm:text-[26px] lg:text-[28px] font-bold text-[var(--text-1)] font-bangla text-left leading-snug">
                    প্রতিটি প্রজেক্টে নিখুঁততা, গুণগত মান এবং শ্রেষ্ঠত্ব
                  </h2>
                  <p className="paragraph text-[15.5px] sm:text-[16.5px] w-full leading-relaxed font-medium !text-left mt-3.5 !text-[var(--text-2)] font-bangla">
                    আমরা সয়েল টেস্ট, আর্কিটেকচারাল ডিজাইন, স্ট্রাকচারাল ডিজাইন,
                    ইন্টেরিয়র ডিজাইন, ডিজিটাল ল্যান্ড সার্ভে এবং ই-জিপি টেন্ডার
                    কনসালটেন্সিসহ নির্মাণ খাতের সকল আধুনিক ও মানসম্মত সেবা প্রদানে
                    বিশেষজ্ঞ। আমাদের অভিজ্ঞ ও দক্ষ টিম প্রতিটি প্রজেক্টে নিখুঁত
                    পরিকল্পনা, সৃজনশীলতা এবং সর্বোচ্চ গুণগত মান নিশ্চিত করতে
                    প্রতিশ্রুতিবদ্ধ। নির্মাণ ও টেন্ডার প্রক্রিয়ার প্রতিটি ধাপে
                    আমরা আধুনিক সমাধান ও নির্ভরযোগ্য সেবা দিয়ে আপনার স্বপ্নকে
                    বাস্তবে রূপ দিই।
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-slate-100">
                  <div>
                    <h3 className="sub_heading inline-block text-base sm:text-lg font-bold text-[var(--text-1)] font-bangla border-b-4 border-[var(--primary-color)] pb-1">
                      আমরা কারা
                    </h3>
                    <p className="paragraph text-[15px] sm:text-[16px] w-full leading-relaxed font-medium !text-left mt-3 !text-[var(--text-2)] font-bangla">
                      সততা, নির্ভরযোগ্যতা এবং কাজের উৎকর্ষতার ভিত্তিতে প্রতিষ্ঠিত
                      বিটিসি (BTC) বর্তমানে নির্মাণ ও ই-জিপি কনসালটেন্সি খাতে একটি
                      আস্থার নাম। আমাদের দক্ষ প্রকৌশলী ও পেশাদার টিম দীর্ঘ অভিজ্ঞতা
                      ও আন্তরিকতার সাথে এমন মানসম্মত প্রজেক্ট ও সেবা প্রদান করে,
                      যা সময়ের পরীক্ষায় উত্তীর্ণ হয়।
                    </p>
                  </div>
                  <div>
                    <h3 className="sub_heading inline-block text-base sm:text-lg font-bold text-[var(--text-1)] font-bangla border-b-4 border-[var(--primary-color)] pb-1">
                      আমরা কী করি
                    </h3>
                    <p className="paragraph text-[15px] sm:text-[16px] w-full leading-relaxed font-medium !text-left mt-3 !text-[var(--text-2)] font-bangla">
                      আবাসিক ভবন থেকে শুরু করে বাণিজ্যিক কমপ্লেক্স, শিল্প প্রতিষ্ঠান
                      এবং সকল সরকারি দপ্তরের ই-জিপি টেন্ডার ও লাইসেন্স সেবা—আমরা
                      আপনার প্রয়োজন অনুযায়ী সম্পূর্ণ ও আধুনিক সমাধান প্রদান করি।
                      নতুন নির্মাণ, ডিজাইন, সংস্কার কিংবা টেন্ডার সাবমিশন—প্রতিটি
                      কাজ আমরা সর্বোচ্চ যত্ন ও নির্ভুলতার সাথে সম্পন্ন করি।
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Project Overview End */}

      {/* Team Start */}
      <div className="team py-20 mt-[80px] bg-[var(--shade-1)] text-center">
        <div className="custom-container">
          <div className="heading_wrap">
            <span className="tag text-sm font-medium font-primary text-[var(--secondary-color)] bg-[var(--primary-color)] px-5 py-2 rounded-full uppercase">
              OUR PROFESSIONALS
            </span>
            <h2 className="title text-[38px] font-medium font-primary text-[var(--text-1)] uppercase pt-[20px] leading-tight">
              Meet Our Leadership
            </h2>
            <p className="paragraph text-base max-w-[590px] leading-relaxed font-medium mx-auto mt-7 text-[var(--text-2)] font-[var(--secondary-font)]">
              Our skilled team combines expertise and passion to deliver
              exceptional results, building trust and lasting relationships
              every step of the way.
            </p>
          </div>
          <div className="row grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 mt-10 max-w-[800px] mx-auto">
            <div className="team_card_wrapper group">
              <div className="card_img relative aspect-square rounded-2xl overflow-hidden shadow-lg">
                <Image
                  src={TeamImage1}
                  alt="Engr. Md. Shah Alom"
                  fill
                  className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-[1.05] group-hover:rotate-1"
                />
                <div className="social absolute bottom-[-60px] left-1/2 transform -translate-x-1/2 flex items-center gap-2 transition-all duration-500 ease-in-out group-hover:bottom-5 z-20">
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-facebook-f z-30 relative"></i>
                  </a>
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-instagram z-30 relative"></i>
                  </a>
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-x-twitter z-30 relative"></i>
                  </a>
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-linkedin-in z-30 relative"></i>
                  </a>
                </div>
              </div>
              <div className="details mt-4">
                <h3 className="name text-[26px] font-medium font-primary text-[var(--text-1)] text-center uppercase">
                  Engr. Md. Shah Alom (Abir)
                </h3>
                <h4 className="profession text-[18px] font-semibold text-[var(--primary-color)] text-center mt-1 uppercase">
                  Managing Director
                </h4>
              </div>
            </div>
            <div className="team_card_wrapper group">
              <div className="card_img relative aspect-square rounded-2xl overflow-hidden shadow-lg">
                <Image
                  src={TeamImage2}
                  alt="MD. Imran Hossain"
                  fill
                  className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-[1.05] group-hover:rotate-1"
                />
                <div className="social absolute bottom-[-60px] left-1/2 transform -translate-x-1/2 flex items-center gap-2 transition-all duration-500 ease-in-out group-hover:bottom-5 z-20">
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-facebook-f z-30 relative"></i>
                  </a>
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-instagram z-30 relative"></i>
                  </a>
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-x-twitter z-30 relative"></i>
                  </a>
                  <a
                    href="#"
                    className="relative w-10 h-10 rounded-full bg-[var(--secondary-color)] flex justify-center items-center text-lg text-[var(--text-1)] after:content-[''] after:absolute after:w-0 after:h-0 after:rounded-full after:bg-[var(--primary-color)] after:transition-all after:duration-300 hover:text-[var(--secondary-color)] hover:after:w-10 hover:after:h-10 after:z-[1] z-20"
                  >
                    <i className="fa-brands fa-linkedin-in z-30 relative"></i>
                  </a>
                </div>
              </div>
              <div className="details mt-4">
                <h3 className="name text-[26px] font-medium font-primary text-[var(--text-1)] text-center uppercase">
                  MD. Imran Hossain
                </h3>
                <h4 className="profession text-[18px] font-semibold text-[var(--primary-color)] text-center mt-1 uppercase">
                  Executive Director
                </h4>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Team End */}

      {/* Our Gallery Start */}
      <div className="our_gallery pt-[80px]">
        <div className="custom-container">
          <div className="flex flex-col lg:flex-row gap-[20px]">
            <div className="w-full lg:w-2/3 flex flex-col gap-[20px] items-stretch">
              <div className="heading_wrap mb-[40px]">
                <span className="tag text-base font-medium font-primary text-[var(--secondary-color)] bg-[var(--primary-color)] py-[5px] px-[20px] rounded-[30px] uppercase">
                  OUR GALLERY
                </span>
                <h2 className="title text-[38px] font-medium max-w-[80%] font-primary text-[var(--text-1)] pt-[20px] uppercase m-0 leading-tight">
                  Our Journey in Pictures, Showcasing Our Craftsmanship
                </h2>
              </div>
              <div className="flex flex-col lg:flex-row gap-[20px]">
                <div className="w-full lg:w-1/2">
                  <div className="group1 w-full rounded-[24px] overflow-hidden transition-all duration-500 aspect-square relative">
                    <Image
                      src={GalleryImage1}
                      alt="Gallery 1"
                      fill
                      className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                    />
                  </div>
                </div>
                <div className="w-full lg:w-1/2">
                  <div className="group1 w-full rounded-[24px] overflow-hidden transition-all duration-500 aspect-square relative">
                    <Image
                      src={GalleryImage2}
                      alt="Gallery 2"
                      fill
                      className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full lg:w-1/3 flex items-stretch">
              <div className="flex gap-[20px] flex-col w-full">
                <div className="group2 w-full h-1/2 rounded-[24px] overflow-hidden transition-all duration-500 relative min-h-[300px]">
                  <Image
                    src={GalleryImage3}
                    alt="Gallery 3"
                    fill
                    className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                  />
                </div>
                <div className="group2 w-full h-1/2 rounded-[24px] overflow-hidden transition-all duration-500 relative min-h-[300px]">
                  <Image
                    src={GalleryImage4}
                    alt="Gallery 4"
                    fill
                    className="object-cover transition-all duration-500 hover:scale-[1.05] hover:rotate-1"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Our Gallery End */}
    </div>
  );
};

export default AboutPage;
