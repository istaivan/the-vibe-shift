#include "VibeRaidSubsystem.h"
#include "VibeKernel.h"
int32 UVibeRaidSubsystem::StartLives() const { return (int32)vibe_start_lives(); }
int32 UVibeRaidSubsystem::MasteryStars(int32 Score, int32 Wave, int32 PeakStreak) const {
	return (int32)vibe_mastery_stars((unsigned)FMath::Max(0,Score),(unsigned)FMath::Max(0,Wave),(unsigned)FMath::Max(0,PeakStreak)); }
int32 UVibeRaidSubsystem::HotStreakMultX100(int32 Streak) const {
	return (int32)vibe_hot_streak_mult_x100((unsigned)FMath::Max(0,Streak)); }
int32 UVibeRaidSubsystem::YugaIndex(int32 Wave) const {
	return (int32)vibe_yuga_index((unsigned)FMath::Max(0,Wave)); }
int32 UVibeRaidSubsystem::YugaBeltMultX100(int32 Yuga) const {
	return (int32)vibe_yuga_belt_mult_x100((unsigned)FMath::Max(0,Yuga)); }
int32 UVibeRaidSubsystem::YugaScoreMultX100(int32 Yuga) const {
	return (int32)vibe_yuga_score_mult_x100((unsigned)FMath::Max(0,Yuga)); }
int32 UVibeRaidSubsystem::MatchScore(int32 N) const {
	return (int32)vibe_match_score((unsigned)FMath::Max(0,N)); }
int32 UVibeRaidSubsystem::EpochEventCount() const { return (int32)vibe_epoch_event_count(); }
