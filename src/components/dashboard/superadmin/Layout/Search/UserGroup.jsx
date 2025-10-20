"use client";
import React, { useEffect, useState, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faComments, faArrowUp, faArrowDown, faMinus, faShield, faMoon, faUser, faPhone, faVenusMars, faSearch, faStar, faHeart, faCheckCircle, faCertificate, faEnvelope, faCalendar, faCoins, faPercent, faMapMarker, faExchangeAlt, faRocket, faUnlockAlt } from '@fortawesome/free-solid-svg-icons';
import styles from '@/css/dashboard/superadmin/usergroup.module.css';
import { useAuth } from '@/context/AuthContext';

const UPLOADS_PREFIX = "https://app.fyndr.live/uploads/";

export default function UserGroup() {
  const { refreshAccessToken, fetchWithAuth } = useAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [userAggregate, setUserAggregate] = useState(null);

  // Helper to call backend safely after refreshing token
  const callApiWithAuth = useCallback(async (url, opts = {}) => {
    const ok = await refreshAccessToken();
    if (!ok) throw new Error("no valid token");
    const res = await fetchWithAuth(url, opts);
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`HTTP ${res.status}: ${txt}`);
    }
    return res.json();
  }, [refreshAccessToken, fetchWithAuth]);

  const loadMostRecent = useCallback(async () => {
    setLoading(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
      // get most recent user
      const user = await callApiWithAuth(`${apiBase}/api/users/most-recent`, { method: 'GET' });
      if (!user || !user.id) {
        setUserAggregate(null);
        return;
      }
      // fetch aggregate
      const aggregate = await callApiWithAuth(`${apiBase}/api/users/${user.id}/aggregate`, { method: 'GET' });
      setUserAggregate(aggregate);
    } catch (err) {
      console.error("Failed to load most recent user:", err);
      setUserAggregate(null);
    } finally {
      setLoading(false);
    }
  }, [callApiWithAuth]);

  useEffect(() => {
    loadMostRecent();
  }, [loadMostRecent]);

  const handleSearch = async (e) => {
    e?.preventDefault();
    const q = (searchQuery || "").trim();
    if (!q) return;
    setLoading(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
      const user = await callApiWithAuth(`${apiBase}/api/users/search?query=${encodeURIComponent(q)}`, { method: 'GET' });
      if (!user || !user.id) {
        // not found
        setUserAggregate(null);
        setLoading(false);
        return;
      }
      const aggregate = await callApiWithAuth(`${apiBase}/api/users/${user.id}/aggregate`, { method: 'GET' });
      setUserAggregate(aggregate);
    } catch (err) {
      console.error("Search failed:", err);
      setUserAggregate(null);
    } finally {
      setLoading(false);
    }
  };

  // derive display user fields
  const user = userAggregate?.user ?? null;
  const photos = userAggregate?.photos ?? [];

  return (
    <div className={styles.userGroup}>
      {/* Search Section */}
      <section className={styles.searchSection}>
        <div className={styles.searchHeader}>
          <div className={styles.titleContainer}>
            <div className={styles.titleWrapper}>
              <h1 className={styles.mainTitle}>User Profile</h1>
              <div className={styles.titleDecoration}>
                <div className={styles.decorationLine}></div>
                <div className={styles.decorationDot}></div>
              </div>
            </div>
            <p className={styles.subtitle}>Comprehensive user insights and management</p>
          </div>
          <div className={styles.searchWrapper}>
            <form onSubmit={handleSearch} className={styles.searchBox}>
              <FontAwesomeIcon icon={faSearch} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search by username or phone number..."
                className={styles.searchInput}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className={styles.searchBtn} disabled={loading}>
                <FontAwesomeIcon icon={faComments} />
                <span>{loading ? 'Searching...' : 'Search'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* If loading show a simple block */}
      {loading && (
  <section className={styles.loadingSection} aria-busy="true" aria-live="polite">
    <div className={styles.loadingHero}>
      <div className={styles.spinner} role="status" aria-label="Loading content"></div>
    </div>
  </section>
)}


      {!loading && !user && (
        <div style={{ padding: 20, color: '#8d6e63' }}>No user selected or user not found.</div>
      )}

      {!loading && user && (
        <>
          {/* Profile Section */}
          <section className={styles.profileSection}>
            <div className={styles.profileHero}>
              <div className={styles.profileMain}>
                <div className={styles.avatarContainer}>
                  <div className={styles.avatarWrapper}>
                    <div className={styles.avatarFrame}>
                      <img
                        src={user.profile_image_url_full ?? (user.profile_image_url ? UPLOADS_PREFIX + user.profile_image_url : '/cf.png')}
                        alt="Profile"
                        className={styles.profileAvatar}
                        onError={(e) => { e.target.src = '/cf.png'; }}
                      />
                    </div>
                    <div className={styles.statusIndicator} data-status={user.is_online ? "online" : "offline"}></div>
                    <div className={styles.verifiedBadge}>
                      {user.is_verified && <FontAwesomeIcon icon={faCheckCircle} />}
                    </div>
                    <div className={styles.avatarDecoration}></div>
                  </div>

                  <div className={styles.profileStats}>
                    <div className={styles.statItem}>
                      <div className={styles.ratingStars}>
                        {[1,2,3,4,5].map(star => (
                          <FontAwesomeIcon key={star} icon={faStar} className={styles.starIcon} />
                        ))}
                      </div>
                      <span className={styles.statLabel}>Rating</span>
                    </div>
                  </div>
                </div>

                <div className={styles.profileInfo}>
                  <div className={styles.userHeader}>
                    <div className={styles.userIdentity}>
                      <h2 className={styles.userName}>@{user.username}</h2>
                      <div className={styles.userBadges}>
                        <div className={styles.genderBadge}>
                          <FontAwesomeIcon icon={faVenusMars} />
                          <span>{user.gender}</span>
                        </div>
                        {user.has_serious_badge && (
                          <div className={styles.seriousBadge}>
                            <FontAwesomeIcon icon={faShield} />
                            <span>Serious</span>
                          </div>
                        )}
                        <div className={styles.ageBadge}>
                          <FontAwesomeIcon icon={faShield} />
                          <span>Age: {user.age ?? '-'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={styles.userMeta}>
                    <div className={styles.metaItem}>
                      <FontAwesomeIcon icon={faCalendar} />
                      <span>Joined {new Date(user.joined).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <p className={styles.userBio}>
                    {user.bio || 'Passionate about meaningful connections and creating memorable experiences.'}
                  </p>

                  <div className={styles.quickStats}>
                    <div className={styles.quickStat}>
                      <div className={styles.quickIconWrapper}>
                        <FontAwesomeIcon icon={faHeart} className={styles.quickIcon} />
                      </div>
                      <div className={styles.quickInfo}>
                        <span className={styles.quickNumber}>{userAggregate.matchesInitiated ?? 0}</span>
                        <span className={styles.quickLabel}>Matches Initiated</span>
                      </div>
                    </div>

                    <div className={styles.quickStat}>
                      <div className={styles.quickIconWrapper}>
                        <FontAwesomeIcon icon={faCheckCircle} className={styles.quickIcon} />
                      </div>
                      <div className={styles.quickInfo}>
                        <span className={styles.quickNumber}>{userAggregate.matchesCompleted ?? 0}</span>
                        <span className={styles.quickLabel}>Matches</span>
                      </div>
                    </div>

                    <div className={styles.quickStat}>
                      <div className={styles.quickIconWrapper}>
                        <FontAwesomeIcon icon={faCheckCircle} className={styles.quickIcon} />
                      </div>
                      <div className={styles.quickInfo}>
                        <span className={styles.quickNumber}>{userAggregate.matchesCompletedChatUnlocked ?? 0}</span>
                        <span className={styles.quickLabel}> Completed (chat unlocked)</span>
                      </div>
                    </div>

                    <div className={styles.quickStat}>
                      <div className={styles.quickIconWrapper}>
                        <FontAwesomeIcon icon={faComments} className={styles.quickIcon} />
                      </div>
                      <div className={styles.quickInfo}>
                        <span className={styles.quickNumber}>{userAggregate.successRate ?? 0}%</span>
                        <span className={styles.quickLabel}>Success Rate</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Photo Gallery */}
              <div className={styles.photoGallery}>
                <div className={styles.galleryHeader}>
                  <h3 className={styles.galleryTitle}>
                    <FontAwesomeIcon icon={faCertificate} />
                    Photo Gallery
                  </h3>
                  <span className={styles.galleryCount}>{photos.length} photos</span>
                </div>
                <div className={styles.galleryGrid}>
                  {photos.map((photo, index) => (
                    <div key={index} className={styles.galleryItem}>
                      <div className={styles.photoFrame}>
                        <img
                          src={photo}
                          alt={`Gallery ${index + 1}`}
                          className={styles.galleryImage}
                          onError={(e) => { e.target.src = '/cf.png'; }}
                        />
                        <div className={styles.photoBadge}>#{index + 1}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Info & Activities */}
          <section className={styles.infoSection}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitleWrapper}>
                <FontAwesomeIcon icon={faCertificate} className={styles.sectionIcon} />
                <h2>User Details</h2>
              </div>
              <div className={styles.sectionActions}>
                <button
                  className={styles.exportBtn}
                  onClick={() => {
                    // optional: implement export by calling an endpoint that returns CSV if you want
                    alert("Export not implemented here.");
                  }}
                >
                  Export Data
                </button>
                <button className={styles.refreshBtn} onClick={loadMostRecent}>Refresh</button>
              </div>
            </div>

            <div className={styles.infoGrid}>
              {/* Serious Badge */}
              <div className={styles.infoCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}><FontAwesomeIcon icon={faShield} /></div>
                  <div className={styles.cardTitle}>
                    <h3>Serious Badge</h3>
                    <span className={styles.cardSubtitle}>Account Verification</span>
                  </div>
                </div>
                <div className={`${styles.cardStatus} ${user.has_serious_badge ? styles.statusActive : styles.statusInactive}`}>
                  {user.has_serious_badge ? (
                    <>
                      <FontAwesomeIcon icon={faArrowUp} />
                      <span>Active - Verified Member</span>
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faMinus} />
                      <span>Not Active</span>
                    </>
                  )}
                </div>
                <p className={styles.cardDescription}>
                  {user.has_serious_badge ? 'This user is committed to meaningful connections and has passed verification' : 'User can activate serious mode for better matching'}
                </p>
              </div>

              {/* Night Pass */}
              <div className={styles.infoCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.cardIcon}><FontAwesomeIcon icon={faMoon} /></div>
                  <div className={styles.cardTitle}>
                    <h3>Night Pass</h3>
                    <span className={styles.cardSubtitle}>Extended Hours</span>
                  </div>
                </div>
                <div className={`${styles.cardStatus} ${user.has_night_pass ? styles.statusActive : styles.statusInactive}`}>
                  {user.has_night_pass ? (
                    <>
                      <FontAwesomeIcon icon={faArrowUp} />
                      <span>Active</span>
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faMinus} />
                      <span>Not Available</span>
                    </>
                  )}
                </div>
                <p className={styles.cardDescription}>
                  {user.has_night_pass ? 'Extended matching hours enabled for night activities' : 'Standard matching hours apply'}
                </p>
              </div>

              {/* Last Match */}
              <div className={styles.matchCard}>
                <div className={styles.matchHeader}>
                  <FontAwesomeIcon icon={faUser} className={styles.matchIcon} />
                  <div className={styles.matchTitle}>
                    <h3>Last Successful Match</h3>
                    <span>Recent connection</span>
                  </div>
                </div>
                <div className={styles.matchInfo}>
                  <div className={styles.matchUser}>
                    <div className={styles.matchAvatarWrapper}>
                      <img src={userAggregate.lastSuccessfulMatch?.profile_image_url_full ?? '/cf.png'} alt="Match" className={styles.matchAvatar} onError={(e)=> e.target.src='/cf.png'} />
                      <div className={styles.matchStatus}></div>
                    </div>
                    <div className={styles.matchDetails}>
                      <span className={styles.matchName}>{userAggregate.lastSuccessfulMatch?.username ?? '—'}</span>
                      <span className={styles.matchDate}>{userAggregate.lastSuccessfulMatch?.connected_at ? new Date(userAggregate.lastSuccessfulMatch.connected_at).toLocaleString() : '—'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Card */}
              <div className={styles.contactCard}>
                <div className={styles.contactHeader}>
                  <FontAwesomeIcon icon={faPhone} className={styles.contactIcon} />
                  <div className={styles.contactTitle}>
                    <h3>Contact Information</h3>
                    <span>User details</span>
                  </div>
                </div>
                <div className={styles.contactInfo}>
                  <div className={styles.contactItem}>
                    <div className={styles.contactIconWrapper}><FontAwesomeIcon icon={faPhone} /></div>
                    <div className={styles.contactDetails}>
                      <span className={styles.contactLabel}>Phone Number</span>
                      <span className={styles.contactValue}>{user.phone_number}</span>
                    </div>
                  </div>
                  <div className={styles.contactItem}>
                    <div className={styles.contactIconWrapper}><FontAwesomeIcon icon={faUser} /></div>
                    <div className={styles.contactDetails}>
                      <span className={styles.contactLabel}>Username</span>
                      <span className={styles.contactValue}>@{user.username}</span>
                    </div>
                  </div>
                  <div className={styles.contactItem}>
                    <div className={styles.contactIconWrapper}><FontAwesomeIcon icon={faVenusMars} /></div>
                    <div className={styles.contactDetails}>
                      <span className={styles.contactLabel}>Gender</span>
                      <span className={styles.contactValue}>{user.gender}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Activity Card */}
              <div className={styles.activityCard}>
                <div className={styles.activityHeader}>
                  <h3>Recent Activity</h3>
                  <span className={styles.activitySubtitle}>Most recent</span>
                </div>
                <div className={styles.activityList}>
                  {(userAggregate.recentActivities || []).slice(0, 12).map((act, idx) => (
                    <div key={idx} className={styles.activityItem}>
                      <div className={styles.activityTimeline}>
                        <div className={styles.activityDot}></div>
                        <div className={styles.activityLine}></div>
                      </div>
                      <div className={styles.activityIcon}>
                        <FontAwesomeIcon icon={
                          act.type === 'transaction_completed' ? faExchangeAlt :
                          act.type.includes('paid') ? faUnlockAlt :
                          act.type === 'is_boosted' ? faRocket :
                          act.type === 'has_night_pass' || act.type === 'has_serious_badge' ? faCheckCircle :
                          faComments
                        } />
                      </div>
                      <div className={styles.activityContent}>
                        <span className={styles.activityText}>{act.text}</span>
                        <span className={styles.activityTime}>{act.time ? new Date(act.time).toLocaleString() : ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </section>
        </>
      )}
    </div>
  );
}
