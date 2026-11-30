#pragma once
#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "VibeDataRows.generated.h"

USTRUCT(BlueprintType)
struct FVibeYugaRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName YugaId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText DisplayName;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 WaveStart = 1;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float BeltMult = 1.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float ScoreMult = 1.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FLinearColor Hue = FLinearColor::White;
};

USTRUCT(BlueprintType)
struct FVibeEpochEventRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName EventId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Quote;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float Duration = 18.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float Weight = 1.f;
};

USTRUCT(BlueprintType)
struct FVibeShardModRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName ModId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) float Weight = 0.02f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FLinearColor Tint = FLinearColor::White;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Description;
};

USTRUCT(BlueprintType)
struct FVibeAchievementRow : public FTableRowBase
{
	GENERATED_BODY()
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FName AchievementId;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) FText Title;
	UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 Threshold = 0;
};
